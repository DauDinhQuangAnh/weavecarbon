'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Building2, LockKeyhole, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  createCorporateGhgInventory,
  fetchCorporateGhgInventories,
  reviewCorporateGhgInventory,
  type CorporateGhgInventory,
  type CorporateGhgInventoryInput,
  type CorporateGhgReview,
  type GhgActivitySource,
  type GhgBoundaryDecision
} from '@/lib/weave-v2/corporateGhgInventoryApi';
import { api } from '@/lib/apiClient';
import { ghgScopeLabelVi } from '@/lib/i18n/serverMessagesVi';
import { findingSummaryDetail, summarizeGhgFindings } from '@/lib/i18n/ghgCodeLabels';
import { usePermissions } from '@/hooks/usePermissions';

const CATEGORY_VI: Record<string, string> = {
  stationary_combustion: 'Đốt nhiên liệu tĩnh (lò hơi, máy phát)',
  mobile_combustion: 'Đốt nhiên liệu phương tiện',
  process_emissions: 'Phát thải quá trình',
  fugitive_emissions: 'Rò rỉ (môi chất lạnh…)',
  purchased_electricity: 'Điện mua',
  purchased_steam: 'Hơi mua',
  purchased_heat: 'Nhiệt mua',
  purchased_cooling: 'Làm mát mua'
};
const INVENTORY_STATUS_VI: Record<string, string> = {
  needs_information: 'Cần bổ sung',
  inventory_review_required: 'Chờ rà soát',
  approved_for_internal_report: 'Đã duyệt nội bộ',
  evidence_review_required: 'Cần rà soát chứng từ',
  rejected: 'Bị từ chối',
  superseded: 'Đã có bản mới hơn'
};
const SEVERITY_VI: Record<string, string> = { blocker: 'Chặn', specialist: 'Cần chuyên gia', warning: 'Lưu ý' };
const scope1Categories = ['stationary_combustion', 'mobile_combustion', 'process_emissions', 'fugitive_emissions'];
const scope2Categories = ['purchased_electricity', 'purchased_steam', 'purchased_heat', 'purchased_cooling'];
const gases = ['CO2', 'CH4', 'N2O', 'HFCs', 'PFCs', 'SF6', 'NF3'];
const today = () => new Date().toISOString().slice(0, 10);
const csv = (value: string) => value.split(',').map((item) => item.trim()).filter(Boolean);
const decisions = (categories: string[], quantified: string[]): GhgBoundaryDecision[] => categories.map((category) => ({
  category, status: quantified.includes(category) ? 'quantified' : 'not_relevant',
  rationale: quantified.includes(category) ? 'Có số liệu từ hóa đơn/hoạt động đã rà soát.' : 'Đã sàng lọc; không phát sinh ở cơ sở.'
}));
const defaultInput = (): CorporateGhgInventoryInput => ({
  inventoryReference: '', inventoryDate: today(), reportingEntityName: '',
  reportingPeriodStart: `${new Date().getUTCFullYear()}-01-01`, reportingPeriodEnd: `${new Date().getUTCFullYear()}-12-31`,
  intendedUse: 'Báo cáo quản trị nội bộ và lập kế hoạch cải thiện kiểm kê.',
  organizationalBoundary: { approach: 'operational_control', description: 'Pháp nhân và cơ sở thuộc quyền kiểm soát vận hành.',
    entities: [{ reference: 'ENTITY-1', name: '', ownershipPercent: 100, included: true, rationale: 'Pháp nhân báo cáo thuộc quyền kiểm soát vận hành.' }] },
  facilities: [{ reference: 'FAC-1', name: '', country: 'VN', included: true,
    rationale: 'Cơ sở thuộc quyền kiểm soát vận hành.', evidenceDocumentIds: [] }], defaultFuelFacilityReference: 'FAC-1',
  operationalBoundary: { scope1: decisions(scope1Categories, ['stationary_combustion']),
    scope2: decisions(scope2Categories, ['purchased_electricity']), scope3Claim: 'not_included', scope3: [] },
  gasCoverage: gases.map((gas) => ({ gas, status: ['CO2', 'CH4', 'N2O'].includes(gas) ? 'quantified' : 'not_relevant',
    rationale: ['CO2', 'CH4', 'N2O'].includes(gas) ? 'Đã tính qua hệ số quy đổi CO₂e.' : 'Đã sàng lọc; không có nguồn phát sinh.' })),
  baseYear: { year: new Date().getUTCFullYear() - 1, emissionsKgCo2e: null,
    recalculationPolicy: 'Tính lại năm cơ sở khi thay đổi cơ cấu hoặc phương pháp vượt ngưỡng trọng yếu.',
    significanceThresholdPercent: 5, structuralChanges: 'Chưa ghi nhận.' },
  scope2Accounting: { marketBasedApplicable: false, locationBasedFactorVersion: 'Vietnam grid emission factor 2023',
    gwpBasis: 'IPCC AR6 100-year', marketBasedMethod: '', contractualInstrumentEvidenceIds: [] },
  fuelFactorMetadata: [{ fuelType: 'diesel', source: 'DEFRA greenhouse gas conversion factors', version: '2025', gwpBasis: 'IPCC AR6 100-year' }],
  additionalSources: [], dataCompletenessPercent: 100,
  dataQualityAssessment: 'Đánh giá độ tin cậy nguồn, tính đại diện về công nghệ/địa lý/thời gian và độ đầy đủ.',
  dataImprovementPlan: 'Thay số ước tính và hệ số chung bằng số liệu công tơ, nhà cung ứng và cơ sở.',
  uncertaintyAssessment: 'Ghi nhận độ không chắc chắn của dữ liệu hoạt động, hệ số phát thải và giả định.',
  biogenicCo2Kg: 0, removalsCo2Kg: 0, offsetsRetiredKgCo2e: 0, exclusions: [], evidenceDocumentIds: [],
  assurance: { verifiedLanguageRequested: false, providerName: '', level: '', statementDate: null, evidenceDocumentId: null },
  limitations: 'Kiểm kê nội bộ Scope 1 và 2. Chưa gồm Scope 3. Chưa có đảm bảo độc lập.', notes: ''
});

export default function CorporateGhgInventoryPanel() {
  const { canMutate } = usePermissions();
  const [input, setInput] = useState<CorporateGhgInventoryInput>(defaultInput);
  const [inventories, setInventories] = useState<CorporateGhgInventory[]>([]);
  const [additionalSourcesJson, setAdditionalSourcesJson] = useState('[]');
  const [scope3Json, setScope3Json] = useState('[]');
  const [reviewNotes, setReviewNotes] = useState('');
  const [busy, setBusy] = useState('');
  const [openCreateDialog, setOpenCreateDialog] = useState(false);

  const latest = inventories[0] || null;
  const load = useCallback(async () => setInventories(await fetchCorporateGhgInventories()), []);
  useEffect(() => { void load().catch(() => setInventories([])); }, [load]);

  const run = async (key: string, action: () => Promise<unknown>, message: string) => {
    setBusy(key);
    try {
      await action();
      toast.success(message);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thực hiện được thao tác kiểm kê.');
    } finally {
      setBusy('');
    }
  };

  const patchDecision = (scope: 'scope1' | 'scope2', category: string, patch: Partial<GhgBoundaryDecision>) =>
    setInput((value) => ({
      ...value,
      operationalBoundary: {
        ...value.operationalBoundary,
        [scope]: value.operationalBoundary[scope].map((item) =>
          item.category === category ? { ...item, ...patch } : item
        )
      }
    }));

  const patchFacility = (index: number, patch: Partial<CorporateGhgInventoryInput['facilities'][number]>) =>
    setInput((value) => {
      const facilities = value.facilities.map((item, i) => i === index ? { ...item, ...patch } : item);
      const previousRef = value.facilities[index]?.reference;
      const defaultFuelFacilityReference =
      patch.reference !== undefined && value.defaultFuelFacilityReference === previousRef ?
      patch.reference :
      value.defaultFuelFacilityReference;
      return { ...value, facilities, defaultFuelFacilityReference };
    });

  const addFacility = () =>
    setInput((value) => ({
      ...value,
      facilities: [...value.facilities, { reference: `FAC-${value.facilities.length + 1}`, name: '', country: 'VN', included: true,
        rationale: 'Cơ sở thuộc quyền kiểm soát vận hành.', evidenceDocumentIds: [] }]
    }));

  const removeFacility = (index: number) =>
    setInput((value) => {
      const facilities = value.facilities.filter((_, i) => i !== index);
      const stillThere = facilities.some((item) => item.reference === value.defaultFuelFacilityReference);
      return { ...value, facilities, defaultFuelFacilityReference: stillThere ? value.defaultFuelFacilityReference : facilities[0]?.reference || '' };
    });

  // Invoices are matched to facilities by exact name, so offer the names the invoices actually carry.
  const loadInvoiceFacilities = async () => {
    try {
      const start = input.reportingPeriodStart.slice(0, 7);
      const end = input.reportingPeriodEnd.slice(0, 7);
      type InvoiceRow = { facility_name?: string; facilityName?: string; billing_period?: string; billingPeriod?: string };
      const response = await api.get<InvoiceRow[] | { items?: InvoiceRow[] }>('/electricity-invoices');
      const rows: InvoiceRow[] = Array.isArray(response) ? response : response?.items || [];
      const names = [...new Set(rows.
      filter((row) => {
        const period = String(row.billing_period || row.billingPeriod || '');
        return period >= start && period <= end;
      }).
      map((row) => String(row.facility_name || row.facilityName || '').trim()).
      filter(Boolean))];
      if (!names.length) {
        toast.info('Không có hóa đơn điện nào trong kỳ báo cáo.');
        return;
      }
      setInput((value) => {
        const existing = new Set(value.facilities.map((item) => item.name.trim().toLowerCase()).filter(Boolean));
        const blank = value.facilities.filter((item) => item.name.trim());
        const added = names.filter((name) => !existing.has(name.toLowerCase())).map((name, i) => ({
          reference: `FAC-${blank.length + i + 1}`, name, country: 'VN', included: true,
          rationale: 'Cơ sở có hóa đơn điện trong kỳ báo cáo.', evidenceDocumentIds: [] as string[]
        }));
        const facilities = [...blank, ...added];
        return { ...value, facilities, defaultFuelFacilityReference: facilities.some((f) => f.reference === value.defaultFuelFacilityReference) ? value.defaultFuelFacilityReference : facilities[0]?.reference || '' };
      });
      toast.success(`Đã thêm ${names.length} tên cơ sở từ hóa đơn trong kỳ.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không tải được hóa đơn điện.');
    }
  };

  const create = () => run('create', async () => {
    const additionalSources = JSON.parse(additionalSourcesJson) as GhgActivitySource[];
    const scope3 = JSON.parse(scope3Json) as GhgBoundaryDecision[];
    await createCorporateGhgInventory({ ...input, additionalSources, operationalBoundary: { ...input.operationalBoundary, scope3 } });
    setOpenCreateDialog(false);
  }, 'Đã tạo bản kiểm kê.');

  const review = (decision: CorporateGhgReview['decision']) =>
    run('review', () => reviewCorporateGhgInventory(latest!.id, {
      reviewerRole: 'corporate_ghg_inventory_reviewer', decision, notes: reviewNotes
    }), decision === 'approved_for_internal_report' ? 'Đã duyệt kiểm kê nội bộ.' : 'Đã ghi kết quả rà soát kiểm kê.');

  return (
    <Card className="mt-4 rounded-xl border-amber-200 shadow-xs">
      <CardHeader className="border-b border-amber-100/60 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base font-bold text-slate-900">
              <Building2 className="h-4 w-4 text-amber-700" />
              <span>Kiểm kê KNK doanh nghiệp / cơ sở</span>
              <Badge variant="outline" className="text-xs font-normal border-amber-300 text-amber-800 bg-amber-50">
                GHG Protocol 2004 · Scope 2 Guidance 2015
              </Badge>
            </CardTitle>
          </div>
          {canMutate && (
            <Button
              size="sm"
              className="h-8 shrink-0 bg-amber-700 hover:bg-amber-800 text-white text-xs font-medium shadow-xs"
              onClick={() => setOpenCreateDialog(true)}
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              Tạo bản kiểm kê
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-5 pt-4">
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 leading-relaxed">
          <AlertTriangle className="mr-2 inline h-4 w-4 align-[-2px] text-amber-700" />
          Kiểm kê nội bộ có kiểm soát. Không phải ISO 14064 certification hay assurance; offsets không được trừ khỏi gross inventory.
          Bộ GHG Protocol/ISO hợp nhất đang phát triển, dự kiến công bố năm 2028.
        </div>

        {latest ? (
          <section className="space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-3">
              <div className="flex items-center gap-2">
                <b className="text-base text-slate-900 font-bold">{latest.inventoryReference} · rev {latest.revision}</b>
                <Badge className="bg-emerald-700">{INVENTORY_STATUS_VI[latest.inventoryStatus] || latest.inventoryStatus}</Badge>
                <Badge variant="outline" className="border-slate-300">{ghgScopeLabelVi(latest.result.inventoryScopeLabel)}</Badge>
              </div>
              <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => void load()}>
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-xs text-slate-500">Scope 1</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{latest.result.totals.scope1KgCo2e.toLocaleString("vi-VN")} <span className="text-xs font-normal text-slate-500">kgCO₂e</span></div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-xs text-slate-500">Scope 2 (location-based)</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{latest.result.totals.scope2LocationBasedKgCo2e.toLocaleString("vi-VN")} <span className="text-xs font-normal text-slate-500">kgCO₂e</span></div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-xs text-slate-500">Tổng S1 + S2</div>
                <div className="text-lg font-bold text-amber-800 mt-0.5">{latest.result.totals.grossScope1AndLocationScope2KgCo2e.toLocaleString("vi-VN")} <span className="text-xs font-normal text-slate-500">kgCO₂e</span></div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-xs text-slate-500">Tín chỉ bù trừ đã hủy</div>
                <div className="text-lg font-bold text-slate-600 mt-0.5">{latest.result.totals.offsetsRetiredKgCo2e.toLocaleString("vi-VN")} <span className="text-xs font-normal text-slate-500">kgCO₂e</span></div>
              </div>
            </div>

            {latest.result.findings.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-xs font-semibold text-slate-700">Điểm cần xử lý ({latest.result.findings.length}):</div>
                {summarizeGhgFindings(latest.result.findings, latest.activitySnapshot as Array<{ sourceReference?: string }>).map((item) => (
                  <p key={item.key} className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-700">
                    <b className="text-amber-800">{SEVERITY_VI[item.severity] || item.severity}</b> · {item.text}
                    {findingSummaryDetail(item) ? <span className="block mt-0.5 text-[11px] text-slate-500">{findingSummaryDetail(item)}</span> : null}
                  </p>
                ))}
              </div>
            )}

            <div>
              <a href={latest.result.sources[0]?.url} target="_blank" rel="noreferrer" className="text-xs text-blue-700 underline font-medium">
                Nguồn GHG Protocol · {latest.rulesetVersion}
              </a>
            </div>

            {canMutate && (
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4">
                <b className="text-xs font-semibold text-slate-800 uppercase tracking-wider">Rà soát kiểm kê · Named inventory review (append-only)</b>
                <Textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Đã rà soát ranh giới, độ đầy đủ, hệ số, độ không chắc chắn và giới hạn"
                  className="text-xs min-h-[60px]"
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" className="h-8 text-xs bg-emerald-700 hover:bg-emerald-800 text-white" disabled={!reviewNotes || latest.automatedStatus !== 'inventory_review_required' || Boolean(busy)} onClick={() => void review('approved_for_internal_report')}>
                    Duyệt nội bộ
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 text-xs" disabled={!reviewNotes || Boolean(busy)} onClick={() => void review('needs_information')}>
                    Cần bổ sung
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 text-xs text-red-700 border-red-200 hover:bg-red-50" disabled={!reviewNotes || Boolean(busy)} onClick={() => void review('rejected')}>
                    Từ chối
                  </Button>
                </div>
              </div>
            )}
          </section>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center space-y-3">
            <Building2 className="mx-auto h-8 w-8 text-slate-400" />
            <p className="text-sm text-slate-600">Chưa có bản kiểm kê phát thải GHG nào được ghi nhận.</p>
            {canMutate && (
              <Button size="sm" className="bg-amber-700 hover:bg-amber-800 text-white text-xs" onClick={() => setOpenCreateDialog(true)}>
                <Plus className="mr-1 h-3.5 w-3.5" />
                Tạo bản kiểm kê đầu tiên
              </Button>
            )}
          </div>
        )}
      </CardContent>

      {/* DIALOG POPUP: Tạo Corporate GHG Inventory Revision */}
      <Dialog open={openCreateDialog} onOpenChange={setOpenCreateDialog}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl p-6">
          <DialogHeader className="border-b pb-3">
            <DialogTitle>Tạo bản kiểm kê KNK doanh nghiệp</DialogTitle>
            <DialogDescription>
              Thiết lập kỳ báo cáo, ranh giới, cơ sở và thông số theo GHG Protocol. Hóa đơn điện/nhiên liệu trong kỳ được lấy tự động; tên cơ sở phải khớp đúng tên trên hóa đơn.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 pt-3">
            <section className="space-y-3">
              <b className="text-xs font-semibold uppercase tracking-wider text-slate-700">Định danh, kỳ báo cáo và ranh giới tổ chức</b>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-xs text-slate-700">Mã kiểm kê</Label>
                  <Input placeholder="VD: GHG-2026-V1" value={input.inventoryReference} onChange={(e) => setInput((v) => ({ ...v, inventoryReference: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-slate-700">Ngày kiểm kê</Label>
                  <Input aria-label="Ngày kiểm kê" type="date" value={input.inventoryDate} onChange={(e) => setInput((v) => ({ ...v, inventoryDate: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-slate-700">Tên pháp nhân báo cáo</Label>
                  <Input placeholder="Tên pháp nhân báo cáo" value={input.reportingEntityName} onChange={(e) => setInput((v) => ({ ...v, reportingEntityName: e.target.value, organizationalBoundary: { ...v.organizationalBoundary, entities: [{ ...v.organizationalBoundary.entities[0], name: e.target.value }] } }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-slate-700">Bắt đầu kỳ báo cáo</Label>
                  <Input aria-label="Bắt đầu kỳ báo cáo" type="date" value={input.reportingPeriodStart} onChange={(e) => setInput((v) => ({ ...v, reportingPeriodStart: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-slate-700">Kết thúc kỳ báo cáo</Label>
                  <Input aria-label="Kết thúc kỳ báo cáo" type="date" value={input.reportingPeriodEnd} onChange={(e) => setInput((v) => ({ ...v, reportingPeriodEnd: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-slate-700">Cách xác định ranh giới</Label>
                  <Select value={input.organizationalBoundary.approach} onValueChange={(approach: CorporateGhgInventoryInput['organizationalBoundary']['approach']) => setInput((v) => ({ ...v, organizationalBoundary: { ...v.organizationalBoundary, approach } }))}>
                    <SelectTrigger aria-label="Cách xác định ranh giới"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="operational_control">Kiểm soát vận hành</SelectItem>
                      <SelectItem value="financial_control">Kiểm soát tài chính</SelectItem>
                      <SelectItem value="equity_share">Tỷ lệ vốn góp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Textarea placeholder="Mục đích sử dụng" value={input.intendedUse} onChange={(e) => setInput((v) => ({ ...v, intendedUse: e.target.value }))} rows={2} />
              <Textarea placeholder="Mô tả ranh giới tổ chức" value={input.organizationalBoundary.description} onChange={(e) => setInput((v) => ({ ...v, organizationalBoundary: { ...v.organizationalBoundary, description: e.target.value } }))} rows={2} />
            </section>

            <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b className="text-xs font-semibold uppercase tracking-wider text-slate-700">Cơ sở trong ranh giới</b>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => void loadInvoiceFacilities()}>
                    Lấy tên cơ sở từ hóa đơn trong kỳ
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={addFacility}>
                    <Plus className="mr-1 h-3 w-3" /> Thêm cơ sở
                  </Button>
                </div>
              </div>
              {input.facilities.map((facility, index) => (
                <div key={index} className="space-y-2 rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="grid gap-2.5 sm:grid-cols-4">
                    <Input placeholder="Mã cơ sở (VD: FAC-BD-01)" value={facility.reference} onChange={(e) => patchFacility(index, { reference: e.target.value })} />
                    <Input placeholder="Tên cơ sở đúng như trên hóa đơn" value={facility.name} onChange={(e) => patchFacility(index, { name: e.target.value })} />
                    <Input placeholder="Mã quốc gia (VN)" value={facility.country} onChange={(e) => patchFacility(index, { country: e.target.value.toUpperCase() })} />
                    <Input placeholder="Mã chứng từ của cơ sở (phân cách dấu phẩy)" value={facility.evidenceDocumentIds.join(', ')} onChange={(e) => patchFacility(index, { evidenceDocumentIds: csv(e.target.value) })} />
                  </div>
                  <div className="flex gap-2">
                    <Textarea placeholder="Lý do đưa vào ranh giới" value={facility.rationale} onChange={(e) => patchFacility(index, { rationale: e.target.value })} rows={1} />
                    {input.facilities.length > 1 &&
                    <Button type="button" size="sm" variant="ghost" className="h-8 text-xs text-red-700" onClick={() => removeFacility(index)}>Bỏ</Button>
                    }
                  </div>
                </div>
              ))}
              <div className="grid gap-2 sm:grid-cols-2 items-center">
                <Label className="text-xs">Cơ sở nhận phát thải từ hóa đơn nhiên liệu</Label>
                <Select value={input.defaultFuelFacilityReference} onValueChange={(reference) => setInput((v) => ({ ...v, defaultFuelFacilityReference: reference }))}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Chọn cơ sở" /></SelectTrigger>
                  <SelectContent>
                    {input.facilities.filter((facility) => facility.reference.trim()).map((facility) => (
                      <SelectItem key={facility.reference} value={facility.reference}>{facility.reference}{facility.name ? ` · ${facility.name}` : ''}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </section>

            <section className="space-y-3">
              <b className="text-xs font-semibold uppercase tracking-wider text-slate-700">Ranh giới hoạt động — quyết định cho từng nguồn Scope 1/2</b>
              {(['scope1', 'scope2'] as const).map((scope) => (
                <div key={scope} className="grid gap-2.5 sm:grid-cols-2">
                  {input.operationalBoundary[scope].map((item) => (
                    <div key={item.category} className="rounded-lg border border-slate-200 p-2.5 text-xs bg-white">
                      <Label className="text-xs font-medium text-slate-700">{scope === 'scope1' ? 'Scope 1' : 'Scope 2'} · {CATEGORY_VI[item.category] || item.category}</Label>
                      <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                        <Select value={item.status} onValueChange={(status: GhgBoundaryDecision['status']) => patchDecision(scope, item.category, { status })}>
                          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="quantified">Định lượng</SelectItem>
                            <SelectItem value="not_relevant">Không phát sinh</SelectItem>
                            <SelectItem value="excluded">Loại trừ (ghi rõ giới hạn)</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input className="h-8 text-xs sm:col-span-2" placeholder="Lý do" value={item.rationale} onChange={(e) => patchDecision(scope, item.category, { rationale: e.target.value })} />
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </section>

            <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/30 p-4">
              <b className="text-xs font-semibold uppercase tracking-wider text-slate-700">Scope 2, năm cơ sở và loại khí</b>
              <div className="grid gap-2.5 sm:grid-cols-4">
                <Input placeholder="Phiên bản hệ số lưới điện" value={input.scope2Accounting.locationBasedFactorVersion} onChange={(e) => setInput((v) => ({ ...v, scope2Accounting: { ...v.scope2Accounting, locationBasedFactorVersion: e.target.value } }))} />
                <Input placeholder="Cơ sở GWP" value={input.scope2Accounting.gwpBasis} onChange={(e) => setInput((v) => ({ ...v, scope2Accounting: { ...v.scope2Accounting, gwpBasis: e.target.value } }))} />
                <Input type="number" placeholder="Năm cơ sở" value={input.baseYear.year} onChange={(e) => setInput((v) => ({ ...v, baseYear: { ...v.baseYear, year: Number(e.target.value) } }))} />
                <Input type="number" min="0" max="100" placeholder="Ngưỡng trọng yếu %" value={input.baseYear.significanceThresholdPercent} onChange={(e) => setInput((v) => ({ ...v, baseYear: { ...v.baseYear, significanceThresholdPercent: Number(e.target.value) } }))} />
              </div>
              <Textarea placeholder="Chính sách tính lại năm cơ sở" value={input.baseYear.recalculationPolicy} onChange={(e) => setInput((v) => ({ ...v, baseYear: { ...v.baseYear, recalculationPolicy: e.target.value } }))} rows={2} />
              <div className="grid gap-2 sm:grid-cols-2">
                {input.gasCoverage.map((item, index) => (
                  <div key={item.gas} className="grid grid-cols-4 gap-2 items-center text-xs">
                    <Label className="text-xs font-semibold">{item.gas}</Label>
                    <Select value={item.status} onValueChange={(status: 'quantified' | 'not_relevant') => setInput((v) => ({ ...v, gasCoverage: v.gasCoverage.map((gas, i) => i === index ? { ...gas, status } : gas) }))}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="quantified">Định lượng</SelectItem>
                        <SelectItem value="not_relevant">Không phát sinh</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input className="h-8 text-xs col-span-2" value={item.rationale} onChange={(e) => setInput((v) => ({ ...v, gasCoverage: v.gasCoverage.map((gas, i) => i === index ? { ...gas, rationale: e.target.value } : gas) }))} />
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/30 p-4">
              <b className="text-xs font-semibold uppercase tracking-wider text-slate-700">Scope 3, nguồn bổ sung và Scope 2 market-based</b>
              <div className="grid gap-3 sm:grid-cols-2">
                <Select value={input.operationalBoundary.scope3Claim} onValueChange={(scope3Claim: CorporateGhgInventoryInput['operationalBoundary']['scope3Claim']) => setInput((v) => ({ ...v, operationalBoundary: { ...v.operationalBoundary, scope3Claim } }))}>
                  <SelectTrigger aria-label="Phạm vi Scope 3"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="not_included">Không gồm Scope 3</SelectItem>
                    <SelectItem value="screened">Scope 3 đã sàng lọc</SelectItem>
                    <SelectItem value="full_inventory">Kiểm kê Scope 3 đầy đủ</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={input.scope2Accounting.marketBasedApplicable ? 'yes' : 'no'} onValueChange={(value) => setInput((v) => ({ ...v, scope2Accounting: { ...v.scope2Accounting, marketBasedApplicable: value === 'yes' } }))}>
                  <SelectTrigger aria-label="Scope 2 market-based"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="no">Không áp dụng market-based</SelectItem>
                    <SelectItem value="yes">Báo cáo Scope 2 song song (location + market)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Quyết định Scope 3 (mảng JSON)</Label>
                <Textarea value={scope3Json} onChange={(e) => setScope3Json(e.target.value)} rows={2} />
              </div>
              <div>
                <Label className="text-xs">Nguồn bổ sung, gồm Scope 2 market-based (mảng JSON)</Label>
                <Textarea value={additionalSourcesJson} onChange={(e) => setAdditionalSourcesJson(e.target.value)} rows={2} />
              </div>
              <Input placeholder="Mã chứng từ hợp đồng năng lượng (I-REC/DPPA)" value={input.scope2Accounting.contractualInstrumentEvidenceIds.join(', ')} onChange={(e) => setInput((v) => ({ ...v, scope2Accounting: { ...v.scope2Accounting, contractualInstrumentEvidenceIds: csv(e.target.value) } }))} />
              <Textarea placeholder="Phương pháp market-based" value={input.scope2Accounting.marketBasedMethod} onChange={(e) => setInput((v) => ({ ...v, scope2Accounting: { ...v.scope2Accounting, marketBasedMethod: e.target.value } }))} rows={2} />
            </section>

            <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/30 p-4">
              <b className="text-xs font-semibold uppercase tracking-wider text-slate-700">Chất lượng dữ liệu, độ không chắc chắn và chứng từ</b>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input type="number" min="0" max="100" placeholder="Độ đầy đủ dữ liệu %" value={input.dataCompletenessPercent} onChange={(e) => setInput((v) => ({ ...v, dataCompletenessPercent: Number(e.target.value) }))} />
                <Input placeholder="Mã chứng từ của kiểm kê (phân cách dấu phẩy)" value={input.evidenceDocumentIds.join(', ')} onChange={(e) => setInput((v) => ({ ...v, evidenceDocumentIds: csv(e.target.value) }))} />
              </div>
              <Textarea placeholder="Đánh giá chất lượng dữ liệu" value={input.dataQualityAssessment} onChange={(e) => setInput((v) => ({ ...v, dataQualityAssessment: e.target.value }))} rows={2} />
              <Textarea placeholder="Kế hoạch cải thiện dữ liệu" value={input.dataImprovementPlan} onChange={(e) => setInput((v) => ({ ...v, dataImprovementPlan: e.target.value }))} rows={2} />
              <Textarea placeholder="Đánh giá độ không chắc chắn" value={input.uncertaintyAssessment} onChange={(e) => setInput((v) => ({ ...v, uncertaintyAssessment: e.target.value }))} rows={2} />
              <Textarea placeholder="Giới hạn" value={input.limitations} onChange={(e) => setInput((v) => ({ ...v, limitations: e.target.value }))} rows={2} />
            </section>
          </div>

          <div className="pt-4 border-t flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpenCreateDialog(false)}>Hủy</Button>
            <Button
              disabled={!input.inventoryReference || !input.reportingEntityName || Boolean(busy)}
              onClick={() => void create()}
              aria-label="Create immutable inventory revision"
              className="bg-amber-700 hover:bg-amber-800 text-white font-medium"
            >
              <LockKeyhole className="mr-2 h-4 w-4" />
              Tạo bản kiểm kê (không sửa được sau khi tạo)
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
