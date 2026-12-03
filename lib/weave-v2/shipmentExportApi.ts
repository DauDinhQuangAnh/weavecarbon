import { api } from '@/lib/apiClient';

import type {
  ExportDocumentType,
  ExportOutputFormat,
  CarrierDocumentType,
  ShipmentExportProfile,
  ShipmentExportLine,
  CarrierDocumentMetadata,
  CarrierDocumentReconciliation,
  CarrierEvidenceDocument,
  VnCustomsProfile,
  VnCustomsEventType,
  VnCustomsExternalEvent,
  VnCustomsReconciliation,
  EuImportProfile,
  EuImportLineDetail,
  EuImportEventType,
  EuImportExternalEvent,
  EuImportReconciliation,
  Ics2Profile,
  Ics2EventType,
  Ics2ExternalEvent,
  Ics2Reconciliation,
  OriginProfile,
  OriginReconciliation,
  ComplianceApplicabilityInput,
  ComplianceApplicabilityReview,
  ComplianceApplicabilityEvaluation,
  TextileFibreLabelInput,
  TextileFibreLabelReview,
  TextileFibreLabelSpecification,
  GpsrTechnicalFileInput,
  GpsrTechnicalFileReview,
  GpsrTechnicalFile,
  GpsrPostMarketEvent,
  ReachSvhcDossierInput,
  ReachSvhcReview,
  ReachSvhcDossier,
  ReachObligationEvent,
  PcfCalculationSnapshot,
  PcfStudyInput,
  PcfStudyReview,
  PcfStudy,
  EnvironmentalClaimInput,
  EnvironmentalClaimReview,
  EnvironmentalClaimDossier,
  ShipmentPackage,
  ShipmentContainer,
  ShipmentExportDocument,
  ExportDocumentReview,
  ShipmentExportBundle,
  ExportReadiness
} from './shipmentExportTypes';

export * from './shipmentExportTypes';

export const emptyShipmentExportProfile = (): ShipmentExportProfile => ({
  targetMarket: 'EU', invoiceNumber: '', invoiceDate: null, invoiceIssuePlace: '',
  packingListNumber: '', packingListDate: null, poContractId: '',
  incotermCode: '', incotermLocation: '', incotermVersion: 'Incoterms 2020',
  currency: '', paymentTerms: '', exporter: {}, importer: {}, consignee: {}, notifyParty: {},
  exporterTaxId: '', importerEori: '', importerVatId: '', portOfLoading: '', portOfDischarge: '', placeOfDelivery: '',
  vesselName: '', voyageNumber: '', carrierName: '', billOfLadingNo: '', containerNo: '', sealNo: '',
  customsDeclarationNo: '', freightAmount: null, insuranceAmount: null,
  discountAmount: null, surchargeAmount: null, customsValueAmount: null, customsValueBasis: '', transportMode: '',
  preferentialOriginClaim: false, metadata: {}
});

export const emptyVnCustomsProfile = (): VnCustomsProfile => ({
  schemaId: 'weavecarbon.vn-export-broker-handoff', schemaVersion: '1.0.0',
  rulesetVersion: 'R04-VN-CUSTOMS-HANDOFF-2026.09.1',
  regulatoryBasisVersion: 'TT38/2015+TT39/2018+TT121/2025@2026-02-01',
  filingPurpose: 'broker_handoff', declarant: { role: 'exporter' }, customsBroker: {},
  customsOfficeCode: '', declarationTypeCode: '', cargoClassificationCode: '',
  transportMethodCode: '', exitCustomsOfficeCode: '', loadingLocationCode: '',
  destinationCountryCode: '', invoiceClassificationCode: '', invoicePaymentMethodCode: '',
  exchangeRate: null, permitRequirementStatus: 'unknown', permitReferences: [],
  inspectionRequirementStatus: 'unknown', inspectionReferences: [], taxTreatment: 'unknown',
  exportDutyRate: null, exportDutyAmount: null, taxBasis: '',
  supportingDocuments: [
    { type: 'commercial_invoice', reference: '' },
    { type: 'packing_list', reference: '' }
  ],
  brokerTargetSchemaId: '', brokerTargetSchemaVersion: '', declarationNotes: '', metadata: {}
});

export const emptyEuImportProfile = (): EuImportProfile => ({
  schemaId: 'weavecarbon.eu-import-declarant-handoff', schemaVersion: '1.0.0',
  rulesetVersion: 'R05-EU-IMPORT-HANDOFF-2026.09.1',
  regulatoryBasisVersion: 'UCC-DA-2015/2446-ANNEX-B+UCC-IA-2015/2447-ANNEX-B@EUCDM-7.0.11',
  filingPurpose: 'declarant_handoff', memberStateCode: '', importer: {}, declarant: {}, representative: {},
  representationType: 'none', customsOfficeCode: '', declarationDatasetCode: '',
  additionalDeclarationType: '', requestedProcedureCode: '', previousProcedureCode: '',
  modeOfTransportAtBorder: '', inlandModeOfTransport: '', borderTransportIdentity: '',
  placeOfGoodsCode: '', deliveryTermsLocation: '', valuationMethodCode: '', exchangeRate: null,
  customsValueCurrency: '', customsValueAmount: null, dutyTreatment: 'unknown', dutyRate: null,
  dutyAmount: null, vatTreatment: 'unknown', vatRate: null, vatAmount: null, taxBasis: '',
  restrictionStatus: 'unknown', restrictionReferences: [], preferenceClaimStatus: 'no_claim',
  preferenceReferences: [], guaranteeRequirementStatus: 'unknown', guaranteeReferences: [],
  supportingDocuments: [
    { type: 'commercial_invoice', reference: '' }, { type: 'packing_list', reference: '' },
    { type: 'carrier_document', reference: '' }
  ],
  targetSystemSchemaId: '', targetSystemSchemaVersion: '', declarationNotes: '', metadata: {}
});

export const emptyIcs2Profile = (): Ics2Profile => ({
  schemaId: 'weavecarbon.ics2-filing-handoff', schemaVersion: '1.0.0',
  rulesetVersion: 'R06-ICS2-FILING-HANDOFF-2026.09.1',
  regulatoryBasisVersion: 'UCC-952/2013-ART127+UCC-DA-2015/2446-ANNEX-B@2026-09-12',
  filingPurpose: 'filer_handoff', ics2Release: 'R3', htiAgreementRef: 'EU-ICS2-TI-V2.0',
  transportMode: 'sea', messageDatasetCode: 'F11', filingRole: 'carrier', filingArrangement: 'multiple',
  localReferenceNumber: '', sender: {}, declarant: {}, representative: {}, customsOfficeFirstEntry: '',
  firstEntryCountry: '', estimatedArrivalAt: '', itineraryCountries: [], conveyanceReference: '',
  containerIndicator: true, masterTransportDocument: { type: '', number: '' },
  activeBorderTransportMeans: { identificationType: '', identificationNumber: '', nationality: '' },
  seals: [], paymentMethodCode: '', targetSystemSchemaId: '', targetSystemSchemaVersion: '',
  technicalPackageId: '', technicalPackageVersion: '', messageNamespace: 'urn:wco:datamodel:eu:ics2:2',
  houseConsignments: [], filingNotes: '', metadata: {}
});

export const emptyOriginProfile = (): OriginProfile => ({
  schemaId: 'weavecarbon.evfta-origin-support-handoff', schemaVersion: '1.0.0',
  rulesetVersion: 'R07-EVFTA-ORIGIN-2026.09.1',
  regulatoryBasisVersion: 'EVFTA-PROTOCOL-1-ART2-6+12-16+ANNEX-II@OJ-L186-2020',
  handoffPurpose: 'origin_specialist_review', claimType: 'certificate_application',
  invoiceTotalEur: null, exporterAuthorizationType: 'none', exporterAuthorizationReference: '',
  territorialityConfirmed: false, nonAlterationConfirmed: false,
  insufficientProcessingExcluded: false, lineAssessments: [], notes: '', metadata: {}
});

const base = (shipmentId: string) => `/export/shipments/${encodeURIComponent(shipmentId)}`;

export const fetchShipmentExportProfile = (shipmentId: string) =>
  api.get<ShipmentExportBundle>(`${base(shipmentId)}/profile`);
export const saveShipmentExportProfile = (shipmentId: string, profile: ShipmentExportProfile) =>
  api.put<ShipmentExportProfile>(`${base(shipmentId)}/profile`, profile);
export const syncShipmentExportLines = (shipmentId: string) =>
  api.post<ShipmentExportLine[]>(`${base(shipmentId)}/lines/sync`, {});
export const updateShipmentExportLine = (shipmentId: string, lineId: string, payload: Partial<ShipmentExportLine>) =>
  api.patch<ShipmentExportLine>(`${base(shipmentId)}/lines/${encodeURIComponent(lineId)}`, payload);
export const fetchShipmentExportReadiness = (shipmentId: string) =>
  api.get<ExportReadiness>(`${base(shipmentId)}/readiness`);
export const saveVnCustomsProfile = (shipmentId: string, profile: VnCustomsProfile) =>
  api.put<VnCustomsProfile>(`${base(shipmentId)}/vn-customs/profile`, profile);
export const fetchVnCustomsReconciliation = (shipmentId: string) =>
  api.get<VnCustomsReconciliation>(`${base(shipmentId)}/vn-customs/reconciliation`);
export const fetchVnCustomsEvents = (shipmentId: string) =>
  api.get<VnCustomsExternalEvent[]>(`${base(shipmentId)}/vn-customs/events`);
export const recordVnCustomsEvent = (
  shipmentId: string,
  payload: {
    exportDocumentId: string; eventType: VnCustomsEventType; externalReference: string;
    evidenceDocumentId: string; actorName: string; actorIdentifier?: string;
    messageCode?: string; messageText?: string; occurredAt: string;
  }
) => api.post<VnCustomsExternalEvent>(`${base(shipmentId)}/vn-customs/events`, payload);
export const saveEuImportProfile = (shipmentId: string, profile: EuImportProfile) => {
  const input = { ...profile } as Record<string, unknown>;
  [
    'id', 'shipmentId', 'updatedAt', 'schemaId', 'schemaVersion',
    'rulesetVersion', 'regulatoryBasisVersion', 'filingPurpose'
  ].forEach((key) => delete input[key]);
  return api.put<EuImportProfile>(`${base(shipmentId)}/eu-import/profile`, input);
};
export const saveEuImportLineDetail = (shipmentId: string, lineId: string, detail: Partial<EuImportLineDetail>) =>
  api.put<EuImportLineDetail>(`${base(shipmentId)}/eu-import/lines/${encodeURIComponent(lineId)}`, detail);
export const fetchEuImportReconciliation = (shipmentId: string) =>
  api.get<EuImportReconciliation>(`${base(shipmentId)}/eu-import/reconciliation`);
export const fetchEuImportEvents = (shipmentId: string) =>
  api.get<EuImportExternalEvent[]>(`${base(shipmentId)}/eu-import/events`);
export const recordEuImportEvent = (
  shipmentId: string,
  payload: {
    exportDocumentId: string; eventType: EuImportEventType; externalReference: string;
    evidenceDocumentId: string; actorName: string; actorIdentifier?: string;
    messageCode?: string; messageText?: string; occurredAt: string;
  }
) => api.post<EuImportExternalEvent>(`${base(shipmentId)}/eu-import/events`, payload);
export const saveIcs2Profile = (shipmentId: string, profile: Ics2Profile) => {
  const input = { ...profile } as Record<string, unknown>;
  [
    'id', 'shipmentId', 'updatedAt', 'schemaId', 'schemaVersion', 'rulesetVersion',
    'regulatoryBasisVersion', 'filingPurpose', 'ics2Release', 'htiAgreementRef'
  ].forEach((key) => delete input[key]);
  return api.put<Ics2Profile>(`${base(shipmentId)}/ics2/profile`, input);
};
export const fetchIcs2Reconciliation = (shipmentId: string) =>
  api.get<Ics2Reconciliation>(`${base(shipmentId)}/ics2/reconciliation`);
export const fetchIcs2Events = (shipmentId: string) =>
  api.get<Ics2ExternalEvent[]>(`${base(shipmentId)}/ics2/events`);
export const recordIcs2Event = (
  shipmentId: string,
  payload: {
    exportDocumentId: string; eventType: Ics2EventType; externalReference: string;
    evidenceDocumentId: string; actorName: string; actorIdentifier?: string;
    messageCode?: string; messageText?: string; occurredAt: string;
  }
) => api.post<Ics2ExternalEvent>(`${base(shipmentId)}/ics2/events`, payload);
export const saveOriginProfile = (shipmentId: string, profile: OriginProfile) => {
  const input = { ...profile } as Record<string, unknown>;
  ['id', 'shipmentId', 'updatedAt', 'schemaId', 'schemaVersion', 'rulesetVersion',
    'regulatoryBasisVersion', 'handoffPurpose'].forEach((key) => delete input[key]);
  return api.put<OriginProfile>(`${base(shipmentId)}/origin/profile`, input);
};
export const fetchOriginReconciliation = (shipmentId: string) =>
  api.get<OriginReconciliation>(`${base(shipmentId)}/origin/reconciliation`);
export const fetchComplianceApplicabilityEvaluations = (shipmentId: string) =>
  api.get<ComplianceApplicabilityEvaluation[]>(`${base(shipmentId)}/compliance/applicability-evaluations`);
export const evaluateComplianceApplicability = (
  shipmentId: string, payload: ComplianceApplicabilityInput
) => api.post<ComplianceApplicabilityEvaluation>(
  `${base(shipmentId)}/compliance/applicability-evaluations`, payload
);
export const reviewComplianceApplicability = (
  shipmentId: string, evaluationId: string,
  payload: {
    reviewerRole: 'compliance_specialist';
    decision: 'confirmed_for_internal_planning' | 'needs_information' | 'rejected';
    notes: string; evidenceDocumentIds?: string[];
  }
) => api.post<ComplianceApplicabilityReview>(
  `${base(shipmentId)}/compliance/applicability-evaluations/${encodeURIComponent(evaluationId)}/reviews`, payload
);
export const fetchTextileFibreLabelSpecifications = (shipmentId: string) =>
  api.get<TextileFibreLabelSpecification[]>(`${base(shipmentId)}/textile-fibre-labels`);
export const createTextileFibreLabelSpecification = (shipmentId: string, payload: TextileFibreLabelInput) =>
  api.post<TextileFibreLabelSpecification>(`${base(shipmentId)}/textile-fibre-labels`, payload);
export const reviewTextileFibreLabelSpecification = (
  shipmentId: string, specificationId: string,
  payload: { reviewerRole: 'textile_label_reviewer'; decision: TextileFibreLabelReview['decision']; notes: string }
) => api.post<TextileFibreLabelReview>(
  `${base(shipmentId)}/textile-fibre-labels/${encodeURIComponent(specificationId)}/reviews`, payload
);
export const fetchGpsrTechnicalFiles = (shipmentId: string) =>
  api.get<GpsrTechnicalFile[]>(`${base(shipmentId)}/gpsr/technical-files`);
export const createGpsrTechnicalFile = (shipmentId: string, payload: GpsrTechnicalFileInput) =>
  api.post<GpsrTechnicalFile>(`${base(shipmentId)}/gpsr/technical-files`, payload);
export const reviewGpsrTechnicalFile = (
  shipmentId: string, technicalFileId: string,
  payload: { reviewerRole: 'product_safety_reviewer'; decision: GpsrTechnicalFileReview['decision']; notes: string }
) => api.post<GpsrTechnicalFileReview>(
  `${base(shipmentId)}/gpsr/technical-files/${encodeURIComponent(technicalFileId)}/reviews`, payload
);
export const fetchGpsrPostMarketEvents = (shipmentId: string, technicalFileId?: string) =>
  api.get<GpsrPostMarketEvent[]>(`${base(shipmentId)}/gpsr/post-market-events${technicalFileId ? `?technicalFileId=${encodeURIComponent(technicalFileId)}` : ''}`);
export const recordGpsrPostMarketEvent = (
  shipmentId: string, technicalFileId: string,
  payload: Pick<GpsrPostMarketEvent, 'eventType' | 'eventReference' | 'occurredAt' | 'summary' | 'severity'>
    & { externalReference?: string; evidenceDocumentId?: string; consumerPersonalDataIncluded?: false; metadata?: Record<string, unknown> }
) => api.post<GpsrPostMarketEvent>(
  `${base(shipmentId)}/gpsr/technical-files/${encodeURIComponent(technicalFileId)}/post-market-events`, payload
);
export const fetchReachSvhcDossiers = (shipmentId: string) =>
  api.get<ReachSvhcDossier[]>(`${base(shipmentId)}/reach/dossiers`);
export const createReachSvhcDossier = (shipmentId: string, payload: ReachSvhcDossierInput) =>
  api.post<ReachSvhcDossier>(`${base(shipmentId)}/reach/dossiers`, payload);
export const reviewReachSvhcDossier = (shipmentId: string, dossierId: string,
  payload: { reviewerRole: 'chemical_compliance_reviewer'; decision: ReachSvhcReview['decision']; notes: string }) =>
  api.post<ReachSvhcReview>(`${base(shipmentId)}/reach/dossiers/${encodeURIComponent(dossierId)}/reviews`, payload);
export const fetchReachObligationEvents = (shipmentId: string, dossierId?: string) =>
  api.get<ReachObligationEvent[]>(`${base(shipmentId)}/reach/obligation-events${dossierId ? `?dossierId=${encodeURIComponent(dossierId)}` : ''}`);
export const recordReachObligationEvent = (shipmentId: string, dossierId: string,
  payload: Pick<ReachObligationEvent, 'eventType' | 'eventReference' | 'occurredAt' | 'summary'>
    & { externalReference?: string; evidenceDocumentId?: string; consumerPersonalDataIncluded?: false; metadata?: Record<string, unknown> }) =>
  api.post<ReachObligationEvent>(`${base(shipmentId)}/reach/dossiers/${encodeURIComponent(dossierId)}/obligation-events`, payload);
export const fetchPcfCalculationSnapshots = (shipmentId: string) =>
  api.get<PcfCalculationSnapshot[]>(`${base(shipmentId)}/pcf/calculation-snapshots`);
export const fetchPcfStudies = (shipmentId: string) =>
  api.get<PcfStudy[]>(`${base(shipmentId)}/pcf/studies`);
export const createPcfStudy = (shipmentId: string, payload: PcfStudyInput) =>
  api.post<PcfStudy>(`${base(shipmentId)}/pcf/studies`, payload);
export const reviewPcfStudy = (shipmentId: string, studyId: string,
  payload: { reviewerRole: 'pcf_practitioner_reviewer'; decision: PcfStudyReview['decision']; notes: string }) =>
  api.post<PcfStudyReview>(`${base(shipmentId)}/pcf/studies/${encodeURIComponent(studyId)}/reviews`, payload);
export const fetchEnvironmentalClaimDossiers = (shipmentId: string) =>
  api.get<EnvironmentalClaimDossier[]>(`${base(shipmentId)}/environmental-claims`);
export const createEnvironmentalClaimDossier = (shipmentId: string, payload: EnvironmentalClaimInput) =>
  api.post<EnvironmentalClaimDossier>(`${base(shipmentId)}/environmental-claims`, payload);
export const reviewEnvironmentalClaimDossier = (
  shipmentId: string, dossierId: string,
  payload: { reviewerRole: 'legal_claim_reviewer'; decision: EnvironmentalClaimReview['decision']; notes: string }
) => api.post<EnvironmentalClaimReview>(
  `${base(shipmentId)}/environmental-claims/${encodeURIComponent(dossierId)}/reviews`, payload
);
export const createShipmentContainer = (shipmentId: string, payload: Partial<ShipmentContainer>) =>
  api.post<ShipmentContainer>(`${base(shipmentId)}/containers`, payload);
export const updateShipmentContainer = (shipmentId: string, containerId: string, payload: Partial<ShipmentContainer>) =>
  api.patch<ShipmentContainer>(`${base(shipmentId)}/containers/${encodeURIComponent(containerId)}`, payload);
export const createShipmentPackage = (shipmentId: string, payload: Partial<ShipmentPackage>) =>
  api.post<ShipmentPackage>(`${base(shipmentId)}/packages`, payload);
export const updateShipmentPackage = (shipmentId: string, packageId: string, payload: Partial<ShipmentPackage>) =>
  api.patch<ShipmentPackage>(`${base(shipmentId)}/packages/${encodeURIComponent(packageId)}`, payload);
export const generateShipmentExportDocument = (shipmentId: string, type: ExportDocumentType, outputFormat?: ExportOutputFormat) =>
  api.post<ShipmentExportDocument>(`${base(shipmentId)}/documents/${type}/generate`, outputFormat ? { outputFormat } : {});
export const issueShipmentExportDocument = (shipmentId: string, documentId: string) =>
  api.post<ShipmentExportDocument>(`${base(shipmentId)}/documents/${encodeURIComponent(documentId)}/issue`, {});
export const reviewShipmentExportDocument = (
  shipmentId: string,
  documentId: string,
  payload: { reviewerRole: 'export_operator' | 'warehouse_reviewer' | 'customs_declaration_reviewer' | 'eu_import_declaration_reviewer' | 'ics2_filing_reviewer' | 'origin_specialist_reviewer'; decision: 'approved' | 'rejected' | 'changes_requested'; notes?: string }
) => api.post<ExportDocumentReview>(`${base(shipmentId)}/documents/${encodeURIComponent(documentId)}/reviews`, payload);

export const uploadCarrierDocument = async (shipmentId: string, file: File, kind: CarrierDocumentType = 'bill_of_lading') => {
  const body = new FormData();
  body.append('file', file);
  body.append('shipmentId', shipmentId);
  body.append('kind', kind);
  body.append('documentName', file.name);
  const response = await api.raw('/evidence/upload', { method: 'POST', body });
  const payload = await response.json() as { data?: { id?: string }; success?: boolean };
  const id = payload.data?.id;
  if (!id) throw new Error('Carrier document upload did not return an evidence id.');
  return { ...payload.data, id };
};

export const createCarrierDocumentMetadata = (shipmentId: string, payload: CarrierDocumentMetadata) =>
  api.post<CarrierEvidenceDocument>(`${base(shipmentId)}/carrier-documents`, payload);
export const updateCarrierDocumentMetadata = (shipmentId: string, carrierDocumentId: string, payload: Partial<CarrierDocumentMetadata>) =>
  api.patch<CarrierEvidenceDocument>(`${base(shipmentId)}/carrier-documents/${encodeURIComponent(carrierDocumentId)}`, payload);
export const deleteCarrierDocumentMetadata = (shipmentId: string, carrierDocumentId: string) =>
  api.delete<{ deleted: true }>(`${base(shipmentId)}/carrier-documents/${encodeURIComponent(carrierDocumentId)}`);
export const fetchCarrierDocumentReconciliation = (shipmentId: string, carrierDocumentId: string) =>
  api.get<CarrierDocumentReconciliation>(`${base(shipmentId)}/carrier-documents/${encodeURIComponent(carrierDocumentId)}/reconciliation`);
export const confirmCarrierDocument = (
  shipmentId: string,
  carrierDocumentId: string,
  payload: { metadataConfirmed: true; confirmationNote: string }
) => api.post<CarrierEvidenceDocument>(`${base(shipmentId)}/carrier-documents/${encodeURIComponent(carrierDocumentId)}/confirm`, payload);

export const uploadVnCustomsEvidence = async (
  shipmentId: string,
  file: File,
  kind: 'customs_broker_response' | 'customs_authority_response' | 'customs_declaration'
) => {
  const body = new FormData();
  body.append('file', file);
  body.append('shipmentId', shipmentId);
  body.append('kind', kind);
  body.append('documentName', file.name);
  const response = await api.raw('/evidence/upload', { method: 'POST', body });
  const payload = await response.json() as { data?: { id?: string }; success?: boolean };
  if (!payload.data?.id) throw new Error('Customs response upload did not return an evidence id.');
  return payload.data as { id: string };
};

export const lockVnCustomsEvidence = (evidenceId: string) =>
  api.post<Record<string, unknown>>(`/evidence/${encodeURIComponent(evidenceId)}/lock`, {});

export const uploadEuImportEvidence = async (
  shipmentId: string,
  file: File,
  kind: 'eu_declarant_response' | 'eu_customs_authority_response' | 'eu_import_declaration'
) => {
  const body = new FormData();
  body.append('file', file);
  body.append('shipmentId', shipmentId);
  body.append('kind', kind);
  body.append('documentName', file.name);
  const response = await api.raw('/evidence/upload', { method: 'POST', body });
  const payload = await response.json() as { data?: { id?: string } };
  if (!payload.data?.id) throw new Error('EU customs evidence upload did not return an evidence id.');
  return payload.data as { id: string };
};

export const lockEuImportEvidence = (evidenceId: string) =>
  api.post<Record<string, unknown>>(`/evidence/${encodeURIComponent(evidenceId)}/lock`, {});

export const uploadIcs2Evidence = async (
  shipmentId: string,
  file: File,
  kind: 'ics2_filer_response' | 'ics2_customs_response' | 'ics2_ens_declaration'
) => {
  const body = new FormData();
  body.append('file', file);
  body.append('shipmentId', shipmentId);
  body.append('kind', kind);
  body.append('documentName', file.name);
  const response = await api.raw('/evidence/upload', { method: 'POST', body });
  const payload = await response.json() as { data?: { id?: string } };
  if (!payload.data?.id) throw new Error('ICS2 evidence upload did not return an evidence id.');
  return payload.data as { id: string };
};

export const lockIcs2Evidence = (evidenceId: string) =>
  api.post<Record<string, unknown>>(`/evidence/${encodeURIComponent(evidenceId)}/lock`, {});

export const uploadOriginEvidence = async (shipmentId: string, file: File) => {
  const body = new FormData();
  body.append('file', file); body.append('shipmentId', shipmentId);
  body.append('kind', 'origin_support'); body.append('documentName', file.name);
  const response = await api.raw('/evidence/upload', { method: 'POST', body });
  const payload = await response.json() as { data?: { id?: string } };
  if (!payload.data?.id) throw new Error('Origin-support upload did not return an evidence id.');
  return payload.data as { id: string };
};

export const lockOriginEvidence = (evidenceId: string) =>
  api.post<Record<string, unknown>>(`/evidence/${encodeURIComponent(evidenceId)}/lock`, {});

export const uploadComplianceApplicabilityEvidence = async (shipmentId: string, file: File) => {
  const body = new FormData();
  body.append('file', file); body.append('shipmentId', shipmentId);
  body.append('kind', 'compliance_assessment'); body.append('documentName', file.name);
  const response = await api.raw('/evidence/upload', { method: 'POST', body });
  const payload = await response.json() as { data?: { id?: string } };
  if (!payload.data?.id) throw new Error('Compliance evidence upload did not return an evidence id.');
  return payload.data as { id: string };
};

export const lockComplianceApplicabilityEvidence = (evidenceId: string) =>
  api.post<Record<string, unknown>>(`/evidence/${encodeURIComponent(evidenceId)}/lock`, {});

export const uploadTextileFibreLabelEvidence = async (shipmentId: string, file: File) => {
  const body = new FormData();
  body.append('file', file); body.append('shipmentId', shipmentId);
  body.append('kind', 'textile_composition_test'); body.append('documentName', file.name);
  const response = await api.raw('/evidence/upload', { method: 'POST', body });
  const payload = await response.json() as { data?: { id?: string } };
  if (!payload.data?.id) throw new Error('Textile-label evidence upload did not return an evidence id.');
  return payload.data as { id: string };
};

export const lockTextileFibreLabelEvidence = (evidenceId: string) =>
  api.post<Record<string, unknown>>(`/evidence/${encodeURIComponent(evidenceId)}/lock`, {});

export const uploadGpsrEvidence = async (shipmentId: string, file: File) => {
  const body = new FormData();
  body.append('file', file); body.append('shipmentId', shipmentId);
  body.append('kind', 'gpsr_technical_file'); body.append('documentName', file.name);
  const response = await api.raw('/evidence/upload', { method: 'POST', body });
  const payload = await response.json() as { data?: { id?: string } };
  if (!payload.data?.id) throw new Error('GPSR evidence upload did not return an evidence id.');
  return payload.data as { id: string };
};

export const lockGpsrEvidence = (evidenceId: string) =>
  api.post<Record<string, unknown>>(`/evidence/${encodeURIComponent(evidenceId)}/lock`, {});

export const uploadReachEvidence = async (shipmentId: string, file: File) => {
  const body = new FormData(); body.append('file', file); body.append('shipmentId', shipmentId);
  body.append('kind', 'reach_lab_report'); body.append('documentName', file.name);
  const response = await api.raw('/evidence/upload', { method: 'POST', body });
  const payload = await response.json() as { data?: { id?: string } };
  if (!payload.data?.id) throw new Error('REACH evidence upload did not return an evidence id.');
  return payload.data as { id: string };
};
export const lockReachEvidence = (evidenceId: string) =>
  api.post<Record<string, unknown>>(`/evidence/${encodeURIComponent(evidenceId)}/lock`, {});

export const uploadPcfStudyEvidence = async (shipmentId: string, file: File) => {
  const body = new FormData(); body.append('file', file); body.append('shipmentId', shipmentId);
  body.append('kind', 'pcf_source'); body.append('documentName', file.name);
  const response = await api.raw('/evidence/upload', { method: 'POST', body });
  const payload = await response.json() as { data?: { id?: string } };
  if (!payload.data?.id) throw new Error('PCF evidence upload did not return an evidence id.');
  return payload.data as { id: string };
};
export const lockPcfStudyEvidence = (evidenceId: string) =>
  api.post<Record<string, unknown>>(`/evidence/${encodeURIComponent(evidenceId)}/lock`, {});

export const uploadEnvironmentalClaimEvidence = async (shipmentId: string, file: File) => {
  const body = new FormData();
  body.append('file', file); body.append('shipmentId', shipmentId);
  body.append('kind', 'environmental_claim_substantiation'); body.append('documentName', file.name);
  const response = await api.raw('/evidence/upload', { method: 'POST', body });
  const payload = await response.json() as { data?: { id?: string } };
  if (!payload.data?.id) throw new Error('Environmental-claim evidence upload did not return an evidence id.');
  return payload.data as { id: string };
};

export const lockEnvironmentalClaimEvidence = (evidenceId: string) =>
  api.post<Record<string, unknown>>(`/evidence/${encodeURIComponent(evidenceId)}/lock`, {});

export const downloadReportFile = async (reportId: string, fallbackName: string) => {
  const response = await api.raw(`/reports/${encodeURIComponent(reportId)}/download`);
  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = match?.[1] || fallbackName;
  link.click();
  URL.revokeObjectURL(url);
};
