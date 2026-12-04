'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { AlertTriangle, CheckCircle2, Eye, FileText, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { EvidenceLevelBadge } from '@/components/evidence/EvidenceLevelBadge';
import { EvidenceTrustBadge } from '@/components/evidence/EvidenceTrustBadge';
import ControlledActivityPromotionPanel from '@/components/evidence/ControlledActivityPromotionPanel';
import { STATUS_LABEL, type EvDoc, type ExtractedField } from '@/components/evidence/evidenceTypes';
import { formatReviewFieldValue, resolveEvidenceTrustScore } from '@/components/evidence/evidenceHelpers';

interface EvidenceReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reviewDoc: EvDoc | null;
  reviewFields: ExtractedField[];
  setReviewFields: Dispatch<SetStateAction<ExtractedField[]>>;
  reviewChecked: boolean;
  setReviewChecked: (checked: boolean) => void;
  promotionRefreshToken: number;
  isViewer: boolean;
  onReupload: () => void;
  onConfirm: () => void;
  onPreviewPdf?: (doc: EvDoc) => Promise<string | null>;
}

export function EvidenceReviewModal({
  open,
  onOpenChange,
  reviewDoc,
  reviewFields,
  setReviewFields,
  reviewChecked,
  setReviewChecked,
  promotionRefreshToken,
  isViewer,
  onReupload,
  onConfirm,
  onPreviewPdf,
}: EvidenceReviewModalProps) {
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
      setPdfPreviewUrl(null);
    }
    onOpenChange(nextOpen);
  };

  const handleTogglePdfPreview = async () => {
    if (!reviewDoc || !onPreviewPdf) return;
    if (pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
      setPdfPreviewUrl(null);
      return;
    }
    setLoadingPdf(true);
    try {
      const url = await onPreviewPdf(reviewDoc);
      if (url) setPdfPreviewUrl(url);
    } finally {
      setLoadingPdf(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw-1rem)] max-w-[100vw] overflow-y-auto rounded-xl p-4 sm:max-w-6xl sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Xem &amp; xác nhận dữ liệu AI đã đọc
          </DialogTitle>
          <DialogDescription className="text-xs">
            AI hỗ trợ đọc và đánh giá mức độ tin cậy — vui lòng kiểm tra
            trước khi dùng cho tính carbon.
          </DialogDescription>
        </DialogHeader>
        {reviewDoc && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <EvidenceLevelBadge level={reviewDoc.verificationLevel} />
                <EvidenceTrustBadge score={resolveEvidenceTrustScore(reviewDoc)} />
                <Badge variant="outline">
                  {STATUS_LABEL[reviewDoc.status] ?? reviewDoc.status}
                </Badge>
              </div>
              {onPreviewPdf && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleTogglePdfPreview()}
                  disabled={loadingPdf}
                  className="h-7 gap-1.5 text-xs"
                >
                  {loadingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : pdfPreviewUrl ? (
                    <FileText className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  {pdfPreviewUrl ? 'Ẩn bản xem trước PDF' : 'Xem tài liệu gốc (PDF)'}
                </Button>
              )}
            </div>
            {pdfPreviewUrl && (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                <iframe
                  title={reviewDoc.fileName || reviewDoc.documentName || 'PDF Preview'}
                  src={pdfPreviewUrl}
                  className="h-[420px] w-full sm:h-[520px]"
                />
              </div>
            )}
            {Array.isArray(reviewDoc.warnings) &&
              reviewDoc.warnings.length > 0 && (
                <Alert className="border-amber-200 bg-amber-50">
                  <AlertTriangle className="h-4 w-4 text-amber-700" />
                  <AlertDescription className="text-xs text-amber-900 space-y-1">
                    {reviewDoc.warnings.map((w, i) => (
                      <div key={i}>• {w}</div>
                    ))}
                  </AlertDescription>
                </Alert>
              )}
            {/* Mobile Review Field Cards (zero horizontal scroll on < md) */}
            <div className="space-y-2 md:hidden">
              {reviewFields.length === 0 ? (
                <div className="rounded-md border p-3 text-center text-xs text-slate-500">
                  {reviewDoc.status === 'extract_failed' && reviewDoc.extractionError
                    ? reviewDoc.extractionError
                    : 'AI chưa trích xuất được trường nào.'}
                </div>
              ) : (
                reviewFields.map((f, i) => (
                  <div key={`m-${f.id}`} className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800">{f.label || f.id}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {f.confidence != null ? `${Math.round(Number(f.confidence) * 100)}%` : '—'}
                      </span>
                    </div>
                    <p className="break-words text-[11px] text-slate-600">
                      AI: {formatReviewFieldValue(f.ai_value) || '—'}
                    </p>
                    {f.user_entered_value && (
                      <p className="text-[10px] text-sky-800">Bạn đã nhập: {formatReviewFieldValue(f.user_entered_value)}</p>
                    )}
                    {f.warning && (
                      <p className="text-[10px] text-amber-800">⚠ {f.warning}</p>
                    )}
                    <Input
                      className="h-8 text-xs"
                      value={formatReviewFieldValue(f.confirmed_value ?? f.ai_value ?? '')}
                      onChange={(e) => {
                        const v = e.target.value;
                        setReviewFields((arr) =>
                          arr.map((x, j) => (j === i ? { ...x, confirmed_value: v } : x))
                        );
                      }}
                    />
                  </div>
                ))
              )}
            </div>
            {/* Desktop Review Table */}
            <div className="hidden overflow-x-auto border rounded-md md:block">
              <table className="w-full text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-2">Trường</th>
                    <th className="text-left p-2">AI đọc được</th>
                    <th className="text-left p-2">Bạn xác nhận</th>
                    <th className="text-left p-2">Độ tin cậy</th>
                  </tr>
                </thead>
                <tbody>
                  {reviewFields.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="p-3 text-center text-slate-500"
                      >
                        {reviewDoc.status === 'extract_failed' && reviewDoc.extractionError
                          ? reviewDoc.extractionError
                          : 'AI chưa trích xuất được trường nào.'}
                      </td>
                    </tr>
                  ) : (
                    reviewFields.map((f, i) => (
                      <tr key={f.id} className="border-t">
                        <td className="p-2 font-medium">{f.label || f.id}</td>
                        <td className="p-2 text-slate-600 max-w-[260px]">
                          <div className="truncate" title={formatReviewFieldValue(f.ai_value) || undefined}>
                            {formatReviewFieldValue(f.ai_value) || '—'}
                          </div>
                          {f.user_entered_value && (
                            <div className="text-[10px] text-sky-800">Bạn đã nhập: {formatReviewFieldValue(f.user_entered_value)}</div>
                          )}
                          {f.warning && (
                            <div className="text-[10px] text-amber-800">⚠ {f.warning}</div>
                          )}
                        </td>
                        <td className="p-2">
                          <Input
                            className="h-7 text-xs"
                            value={
                              formatReviewFieldValue(f.confirmed_value ?? f.ai_value ?? '')
                            }
                            onChange={(e) => {
                              const v = e.target.value;
                              setReviewFields((arr) =>
                                arr.map((x, j) =>
                                  j === i
                                    ? { ...x, confirmed_value: v }
                                    : x
                                )
                              );
                            }}
                          />
                        </td>
                        <td className="p-2 font-mono">
                          {f.confidence != null
                            ? `${Math.round(Number(f.confidence) * 100)}%`
                            : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {reviewFields.length > 0 && !['locked', 'verified', 'third_party_verified'].includes(reviewDoc.status || '') && (
              <label className="flex items-start gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={reviewChecked}
                  onChange={(event) => setReviewChecked(event.target.checked)}
                />
                <span>
                  Tôi đã đối chiếu từng trường ở cột &quot;Bạn xác nhận&quot; với chứng từ gốc. Sau khi xác nhận, chứng từ sẽ bị khóa và không sửa được số liệu.
                </span>
              </label>
            )}
            <ControlledActivityPromotionPanel
              evidenceId={reviewDoc.id}
              refreshToken={promotionRefreshToken}
            />
          </div>
        )}
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {isViewer ? 'Đóng' : 'Huỷ'}
          </Button>
          {!isViewer && (
            <Button
              variant="outline"
              onClick={onReupload}
            >
              Tải lại chứng từ
            </Button>
          )}
          {!isViewer && reviewFields.length > 0 && !['locked', 'verified', 'third_party_verified'].includes(reviewDoc?.status || '') && (
            <Button
              onClick={onConfirm}
              disabled={!reviewChecked}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              Xác nhận dữ liệu
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
