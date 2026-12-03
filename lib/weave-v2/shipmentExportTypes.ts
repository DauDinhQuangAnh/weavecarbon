export type ExportDocumentType =
  | 'commercial_invoice'
  | 'packing_list'
  | 'carbon_annex'
  | 'origin_workbook'
  | 'ics2_dataset'
  | 'vn_customs_handoff'
  | 'eu_import_handoff';

export type ExportOutputFormat = 'xlsx' | 'pdf' | 'csv' | 'json';
export type CarrierDocumentType = 'bill_of_lading' | 'fbl' | 'air_waybill' | 'cmr' | 'cim';
export type CarrierTransportMode = 'sea' | 'air' | 'road' | 'rail' | 'multimodal';

export interface ExportParty {
  name?: string;
  address?: string;
  country?: string;
  contact?: string;
  taxId?: string;
}

export interface ShipmentExportProfile {
  id?: string;
  shipmentId?: string;
  targetMarket: string;
  invoiceNumber: string;
  invoiceDate: string | null;
  invoiceIssuePlace: string;
  packingListNumber: string;
  packingListDate: string | null;
  poContractId: string;
  incotermCode: string;
  incotermLocation: string;
  incotermVersion: string;
  currency: string;
  paymentTerms: string;
  exporter: ExportParty;
  importer: ExportParty;
  consignee: ExportParty;
  notifyParty: ExportParty;
  exporterTaxId: string;
  importerEori: string;
  importerVatId: string;
  portOfLoading: string;
  portOfDischarge: string;
  placeOfDelivery: string;
  vesselName: string;
  voyageNumber: string;
  carrierName: string;
  billOfLadingNo: string;
  containerNo: string;
  sealNo: string;
  customsDeclarationNo: string;
  freightAmount: number | null;
  insuranceAmount: number | null;
  discountAmount: number | null;
  surchargeAmount: number | null;
  customsValueAmount: number | null;
  customsValueBasis: string;
  transportMode: string;
  preferentialOriginClaim: boolean;
  metadata: Record<string, unknown>;
}

export interface ShipmentExportLine {
  id: string;
  lineNumber: number;
  sku: string;
  goodsDescription: string;
  hsCode: string;
  originCountry: string;
  styleCode: string;
  sizeLabel: string;
  colorLabel: string;
  lotNumber: string;
  hsCodeConfirmed: boolean;
  hsCodeSource: string;
  hsCodeRuleset: string;
  hsCodeEffectiveDate: string | null;
  hsCodeConfirmedBy: string | null;
  hsCodeConfirmedAt: string | null;
  quantity: number;
  unit: string;
  unitPrice: number | null;
  currency: string;
  netWeightKg: number | null;
  grossWeightKg: number | null;
  embeddedCo2eKg: number | null;
  packageRefs?: Array<{ packageNumber: string; quantity: number }>;
  carbonAuthority: {
    authoritative: true;
    snapshotId: string;
    snapshotVersion: number;
    engineVersion: string;
    methodologyVersion: string;
    factorRegistryVersion: string;
    gwpBasis: string;
    boundary: string;
    canonicalInputHash: string;
    factorSnapshot: unknown[];
    allocationMethod: string;
  } | null;
}

export interface CarrierDocumentMetadata {
  id?: string;
  evidenceDocumentId: string;
  documentType: CarrierDocumentType;
  contractLevel: 'master' | 'house' | 'direct';
  transportMode: CarrierTransportMode;
  documentNumber: string;
  version?: number;
  status?: 'draft' | 'confirmed' | 'superseded' | 'rejected';
  issuerName: string;
  issuerIdentifier: string;
  issueDate: string | null;
  issuePlace: string;
  onBoardDate: string | null;
  shipper: ExportParty;
  consignee: ExportParty;
  notifyParty: ExportParty;
  vesselName: string;
  voyageNumber: string;
  flightNumber: string;
  vehicleRegistration: string;
  trainNumber: string;
  placeOfReceipt: string;
  placeOfLoading: string;
  placeOfDischarge: string;
  placeOfDelivery: string;
  goodsDescription: string;
  packageCount: number | null;
  packageType: string;
  marksAndNumbers: string;
  grossWeightKg: number | null;
  measurementCbm: number | null;
  containerNumbers: string[];
  sealNumbers: string[];
  freightTerms: 'prepaid' | 'collect' | 'other' | '';
  paymentTerms: string;
  authenticationMethod: string;
  authenticationReference: string;
  authenticityStatus: 'unverified' | 'operator_confirmed' | 'issuer_verified' | 'rejected';
  originalStatus: 'original' | 'copy' | 'electronic' | 'sea_waybill' | 'non_negotiable' | 'unknown';
  negotiable: boolean | null;
  metadataSource: 'manual' | 'ocr_confirmed' | 'carrier_api';
  metadata: Record<string, unknown>;
  supersedesId: string | null;
  confirmerName?: string | null;
  confirmationNote?: string | null;
  confirmedAt?: string | null;
}

export interface CarrierReconciliationCheck {
  code: string;
  status: 'ready' | 'missing' | 'invalid';
  message: string | null;
  fieldPath: string;
  expected: unknown;
  actual: unknown;
  blocking: boolean;
}

export interface CarrierDocumentReconciliation {
  status: 'passed' | 'failed';
  checks: CarrierReconciliationCheck[];
  rulesetVersion: string;
  sourceSnapshotSha256: string;
  confirmedAndCurrent: boolean;
  summary: {
    expectedPackageCount: number;
    expectedGrossWeightKg: number;
    expectedMeasurementCbm: number;
    expectedContainerNumbers: string[];
    expectedSealNumbers: string[];
  };
}

export interface CarrierEvidenceDocument {
  id: string;
  type: string;
  name: string;
  status: string;
  checksumSha256?: string | null;
  fileSizeBytes?: number;
  validFrom?: string | null;
  validTo?: string | null;
  structured: CarrierDocumentMetadata | null;
  latestReconciliation: (CarrierDocumentReconciliation & {
    id: string;
    reconcilerName: string;
    reconciledAt: string;
  }) | null;
}

export interface VnCustomsProfile {
  id?: string;
  shipmentId?: string;
  updatedAt?: string;
  schemaId: 'weavecarbon.vn-export-broker-handoff';
  schemaVersion: '1.0.0';
  rulesetVersion: string;
  regulatoryBasisVersion: string;
  filingPurpose: 'broker_handoff';
  declarant: ExportParty & { role?: 'exporter' | 'customs_broker' };
  customsBroker: ExportParty & { code?: string };
  customsOfficeCode: string;
  declarationTypeCode: string;
  cargoClassificationCode: string;
  transportMethodCode: string;
  exitCustomsOfficeCode: string;
  loadingLocationCode: string;
  destinationCountryCode: string;
  invoiceClassificationCode: string;
  invoicePaymentMethodCode: string;
  exchangeRate: number | null;
  permitRequirementStatus: 'unknown' | 'not_required' | 'required';
  permitReferences: Array<Record<string, unknown>>;
  inspectionRequirementStatus: 'unknown' | 'not_required' | 'required';
  inspectionReferences: Array<Record<string, unknown>>;
  taxTreatment: 'unknown' | 'not_subject' | 'exempt' | 'taxable';
  exportDutyRate: number | null;
  exportDutyAmount: number | null;
  taxBasis: string;
  supportingDocuments: Array<Record<string, unknown>>;
  brokerTargetSchemaId: string;
  brokerTargetSchemaVersion: string;
  declarationNotes: string;
  metadata: Record<string, unknown>;
}

export type VnCustomsEventType =
  | 'broker_received' | 'broker_validated' | 'broker_rejected'
  | 'authority_submitted' | 'authority_accepted' | 'authority_rejected'
  | 'authority_released' | 'authority_cancelled'
  | 'amendment_requested' | 'amendment_submitted';

export interface VnCustomsExternalEvent {
  id: string;
  shipmentId: string;
  exportDocumentId: string;
  eventType: VnCustomsEventType;
  sourceType: 'broker' | 'authority';
  externalReference: string;
  messageCode: string;
  messageText: string;
  evidenceDocumentId: string;
  evidenceSha256: string;
  evidenceFileSizeBytes: number;
  documentPayloadSha256: string;
  documentFileSha256: string;
  actorName: string;
  actorIdentifier: string;
  occurredAt: string;
  recorderName: string;
  recorderEmail: string | null;
  createdAt: string;
}

export interface VnCustomsReconciliation {
  status: 'passed' | 'failed';
  rulesetVersion: string;
  sourceSnapshotSha256: string;
  schema: { id: string; version: string; regulatoryBasisVersion: string };
  checks: CarrierReconciliationCheck[];
  summary: {
    goodsLineCount: number;
    packageCount: number;
    netWeightKg: number;
    grossWeightKg: number;
    invoiceTotal: number;
    customsValue: number | null;
    carrierDocumentId: string | null;
  };
}

export interface EuImportParty extends ExportParty {
  eori?: string;
}

export interface EuImportProfile {
  id?: string;
  shipmentId?: string;
  updatedAt?: string;
  schemaId: 'weavecarbon.eu-import-declarant-handoff';
  schemaVersion: '1.0.0';
  rulesetVersion: string;
  regulatoryBasisVersion: string;
  filingPurpose: 'declarant_handoff';
  memberStateCode: string;
  importer: EuImportParty;
  declarant: EuImportParty;
  representative: EuImportParty;
  representationType: 'none' | 'direct' | 'indirect';
  customsOfficeCode: string;
  declarationDatasetCode: string;
  additionalDeclarationType: string;
  requestedProcedureCode: string;
  previousProcedureCode: string;
  modeOfTransportAtBorder: string;
  inlandModeOfTransport: string;
  borderTransportIdentity: string;
  placeOfGoodsCode: string;
  deliveryTermsLocation: string;
  valuationMethodCode: string;
  exchangeRate: number | null;
  customsValueCurrency: string;
  customsValueAmount: number | null;
  dutyTreatment: 'unknown' | 'not_subject' | 'exempt' | 'payable';
  dutyRate: number | null;
  dutyAmount: number | null;
  vatTreatment: 'unknown' | 'not_subject' | 'exempt' | 'payable';
  vatRate: number | null;
  vatAmount: number | null;
  taxBasis: string;
  restrictionStatus: 'unknown' | 'not_required' | 'required';
  restrictionReferences: Array<Record<string, unknown>>;
  preferenceClaimStatus: 'no_claim' | 'claimed';
  preferenceReferences: Array<Record<string, unknown>>;
  guaranteeRequirementStatus: 'unknown' | 'not_required' | 'required';
  guaranteeReferences: Array<Record<string, unknown>>;
  supportingDocuments: Array<Record<string, unknown>>;
  targetSystemSchemaId: string;
  targetSystemSchemaVersion: string;
  declarationNotes: string;
  metadata: Record<string, unknown>;
}

export interface EuImportLineDetail {
  id?: string;
  shipmentId?: string;
  exportLineId: string;
  taricCode: string;
  taricSource: string;
  taricVersion: string;
  taricEffectiveDate: string | null;
  taricConfirmed: boolean;
  taricConfirmedBy?: string | null;
  taricConfirmedAt?: string | null;
  supplementaryUnitCode: string;
  additionalCodes: string[];
  nationalAdditionalCodes: string[];
  preferenceCode: string;
  requestedProcedureCode: string;
  previousProcedureCode: string;
  metadata: Record<string, unknown>;
}

export type EuImportEventType =
  | 'declarant_received' | 'declarant_validated' | 'declarant_rejected'
  | 'authority_submitted' | 'authority_accepted' | 'authority_rejected'
  | 'authority_released' | 'authority_cancelled'
  | 'amendment_requested' | 'amendment_submitted';

export interface EuImportExternalEvent extends Omit<VnCustomsExternalEvent, 'eventType' | 'sourceType'> {
  eventType: EuImportEventType;
  sourceType: 'declarant' | 'authority';
}

export interface EuImportReconciliation {
  status: 'passed' | 'failed';
  rulesetVersion: string;
  sourceSnapshotSha256: string;
  schema: { id: string; version: string; regulatoryBasisVersion: string; eucdmVersion?: string };
  checks: CarrierReconciliationCheck[];
  summary: {
    memberStateCode: string;
    goodsLineCount: number;
    mappedLineCount: number;
    packageCount: number;
    netWeightKg: number;
    grossWeightKg: number;
    customsValue: number | null;
    carrierDocumentId: string | null;
  };
}

export interface Ics2Party extends ExportParty {
  eori?: string;
  contactName?: string;
  phone?: string;
  email?: string;
}

export interface Ics2HouseConsignment {
  id: string;
  transportDocumentType: string;
  transportDocumentNumber: string;
  ucr: string;
  consignor: Ics2Party;
  consignee: Ics2Party;
  buyer: Ics2Party;
  seller: Ics2Party;
  destinationCountry: string;
  placeOfDelivery: string;
  grossMassKg: number | null;
  packageCount: number | null;
  goodsLineIds: string[];
  additionalSupplyChainActors: Ics2Party[];
  metadata: Record<string, unknown>;
}

export interface Ics2Profile {
  id?: string;
  shipmentId?: string;
  updatedAt?: string;
  schemaId: 'weavecarbon.ics2-filing-handoff';
  schemaVersion: '1.0.0';
  rulesetVersion: string;
  regulatoryBasisVersion: string;
  filingPurpose: 'filer_handoff';
  ics2Release: 'R3';
  htiAgreementRef: 'EU-ICS2-TI-V2.0';
  transportMode: 'sea' | 'inland_waterway' | 'air' | 'road' | 'rail';
  messageDatasetCode: string;
  filingRole: 'carrier' | 'house_level_filer' | 'express_carrier' | 'postal_operator' | 'representative';
  filingArrangement: 'single' | 'multiple';
  localReferenceNumber: string;
  sender: Ics2Party;
  declarant: Ics2Party;
  representative: Ics2Party;
  customsOfficeFirstEntry: string;
  firstEntryCountry: string;
  estimatedArrivalAt: string;
  itineraryCountries: string[];
  conveyanceReference: string;
  containerIndicator: boolean;
  masterTransportDocument: { type: string; number: string };
  activeBorderTransportMeans: { identificationType: string; identificationNumber: string; nationality: string };
  seals: string[];
  paymentMethodCode: string;
  targetSystemSchemaId: string;
  targetSystemSchemaVersion: string;
  technicalPackageId: string;
  technicalPackageVersion: string;
  messageNamespace: string;
  houseConsignments: Ics2HouseConsignment[];
  filingNotes: string;
  metadata: Record<string, unknown>;
}

export type Ics2EventType =
  | 'filer_received' | 'filer_validated' | 'filer_rejected'
  | 'authority_registered' | 'authority_rejected' | 'risk_referral' | 'do_not_load'
  | 'assessment_complete' | 'amendment_requested' | 'amendment_registered'
  | 'invalidation_requested' | 'invalidated';

export interface Ics2ExternalEvent extends Omit<VnCustomsExternalEvent, 'eventType' | 'sourceType'> {
  eventType: Ics2EventType;
  sourceType: 'filer' | 'authority';
}

export interface Ics2Reconciliation {
  status: 'ready' | 'blocked';
  rulesetVersion: string;
  sourceSnapshotSha256: string;
  schema: { id: string; version: string; regulatoryBasisVersion: string; ics2Release: string };
  checks: CarrierReconciliationCheck[];
  blockingCodes: string[];
}

export type OriginRuleCode =
  | 'CH61_CUT_SEWN_KNITTING_AND_MAKING_UP'
  | 'CH61_KNITTED_TO_SHAPE_SPINNING_OR_EXTRUSION_AND_KNITTING'
  | 'CH62_GENERAL_WEAVING_AND_MAKING_UP'
  | 'CH64_GENERAL_EXCLUDES_6406_UPPER_ASSEMBLY'
  | 'SPECIALIST_RULE_REVIEW';

export interface OriginMaterial {
  id: string; reference: string; description: string; hsCode: string; supplierName: string;
  originCountry: string; originStatus: 'originating' | 'non_originating' | 'cumulated' | 'unknown';
  cumulationBasis: 'none' | 'eu_bilateral' | 'asean_article_3_2' | 'korea_fabric_article_3_7';
  value: number | null; weightKg: number | null; evidenceDocumentId: string;
  isUpperAssemblyAffixedToSole: boolean | null; notes: string;
}

export interface OriginLineAssessment {
  exportLineId: string; ruleCode: OriginRuleCode | ''; ruleSourcePage: string;
  specialistRuleText: string; productionProcesses: string[]; exWorksPrice: number | null;
  nonOriginatingMaterialValue: number | null; materials: OriginMaterial[]; notes: string;
}

export interface OriginProfile {
  id?: string; shipmentId?: string; updatedAt?: string;
  schemaId: 'weavecarbon.evfta-origin-support-handoff'; schemaVersion: '1.0.0';
  rulesetVersion: string; regulatoryBasisVersion: string; handoffPurpose: 'origin_specialist_review';
  claimType: 'certificate_application' | 'origin_declaration_draft'; invoiceTotalEur: number | null;
  exporterAuthorizationType: 'none' | 'approved' | 'registered'; exporterAuthorizationReference: string;
  territorialityConfirmed: boolean; nonAlterationConfirmed: boolean;
  insufficientProcessingExcluded: boolean; lineAssessments: OriginLineAssessment[];
  notes: string; metadata: Record<string, unknown>;
}

export interface OriginReconciliation {
  status: 'not_applicable' | 'blocked' | 'ready_for_specialist_review';
  applicability: 'PREFERENCE_NOT_CLAIMED' | 'PREFERENCE_CLAIMED';
  sourceSnapshotSha256: string; schema: { id: string; version: string; rulesetVersion: string };
  checks: CarrierReconciliationCheck[]; blockingCodes: string[];
}

export interface ComplianceMaterialFact {
  reference: string; description: string; hsCode: string; originCountry: string;
  percentageByWeight: number | null; animalOrigin: boolean | null; substancesScreened: boolean | null;
  speciesScientificName: string; specimenDescription: string; wildlifeSourceCode: string;
  countryOfExport: string; citesDocumentReference: string; euImportPermitReference: string;
  wildlifeDocumentsVerified: boolean | null;
}

export interface ComplianceApplicabilityInput {
  assessmentDate: string; productCategory: string; intendedUse: string; consumerGroup: string;
  importerRole: string; salesChannels: string[]; consumerProduct: boolean;
  placedOnEuMarket: boolean; textileFibrePercent: number | null;
  reachContext: {
    directAndProlongedSkinOrOralContact: boolean | null;
    washableInWaterDuringNormalLifecycle: boolean | null;
    secondHand: boolean | null; exclusivelyRecycledWithoutNpe: boolean | null;
    leatherPartsContactSkin: boolean | null;
  };
  packagingContext: {
    present: boolean | null; types: string[]; materials: string[]; reusable: boolean | null;
    supplierIdentified: boolean | null; customerIdentified: boolean | null;
    directDistanceSaleToEuEndUser: boolean | null; producerRoleAssessed: boolean | null;
  };
  materialFacts: ComplianceMaterialFact[]; notes: string;
}

export interface ComplianceApplicabilityMatch {
  code: string;
  decision: 'not_triggered' | 'requirements_identified' | 'specialist_review_required';
  risk: string; matchPrecision: string; reason: string; sourceId: string | null;
  matchedProductCodes: string[]; requiredEvidenceTypes: string[];
}

export interface ComplianceApplicabilityReview {
  id: string; evaluationId: string; reviewerId: string; reviewerRole: 'compliance_specialist';
  reviewerName: string | null; reviewerEmail: string | null;
  decision: 'confirmed_for_internal_planning' | 'needs_information' | 'rejected';
  notes: string; inputSha256: string; resultSha256: string;
  evidenceSnapshot: Array<{ id: string; type?: string; name?: string; checksumSha256?: string }>;
  createdAt: string;
}

export interface ComplianceApplicabilityEvaluation {
  id: string; shipmentId: string; rulesetId: string; rulesetVersion: string;
  rulesetCoverage: 'limited' | 'complete'; sourceManifestSha256: string;
  assessmentDate: string; input: Record<string, unknown>; inputSha256: string;
  result: {
    status: 'not_applicable' | 'requirements_identified' | 'specialist_review_required';
    specialistReviewRequired: boolean; missingInputs: string[]; matches: ComplianceApplicabilityMatch[];
    classifications?: Array<{
      exportLineId: string; sku: string; operatorDescription: string;
      declaredCnCode: string | null; declaredTaricCode: string | null;
      datasetId: string; datasetVersion: string; datasetDescription: string | null;
      category: string | null; legalRouteCodes: string[]; matchStatus: string; matchPrecision: string;
      operatorDescriptionReviewRequired: boolean; consultationUrl: string | null;
    }>;
    restrictionScreenings?: Array<{
      ruleId: string; entryNumber: string; substanceGroup: string;
      threshold: { operator: string; value: number; unit: string };
      scope: string; scopeStatus: string; reason: string; missingScopeFacts: string[];
      matchedProductCodes: string[]; sourceId: string; datasetId: string; datasetVersion: string;
      requiredEvidenceTypes: string[];
    }>;
    speciesScreenings?: Array<{
      materialReference: string; materialDescription: string; materialSource: string;
      operatorScientificName: string; specimenDescription: string;
      countryOfOrigin: string; countryOfExport: string; wildlifeSourceCode: string;
      citesDocumentReference: string; euImportPermitReference: string;
      wildlifeDocumentsVerified: boolean | null; datasetId: string; datasetVersion: string;
      matchedScientificName: string | null; commonName: string | null;
      citesAppendix: string | null; euAnnex: string | null; euListingTaxon: string | null;
      euListingBasis: string | null; commercialPurposeReviewRequired: boolean | null;
      sourceId: string; matchStatus: string; missingFacts: string[]; validationIssues: string[];
      documentGaps: string[]; requiredEvidenceTypes: string[]; currentSuspensionCheckRequired: boolean;
    }>;
    requiredEvidenceTypes: string[];
    datasets?: Array<{ id: string; version: string; coverageStatus: string; sha256: string }>;
    sources: Array<{ id: string; title: string; url: string; version: string }>;
    disclaimer: string; resultSha256: string;
  };
  resultSha256: string;
  status: 'not_applicable' | 'requirements_identified' | 'specialist_review_required';
  createdBy: string; createdAt: string; latestReview: ComplianceApplicabilityReview | null;
}

export interface TextileFibreLabelInput {
  specificationReference: string; assessmentDate: string; productReference: string; productCategory: string;
  specialProductCategory: 'standard' | 'annex_iv' | 'annex_v' | 'annex_vi' | 'unknown';
  textileFibrePercent: number; marketCodes: string[];
  components: Array<{
    componentReference: string; componentName: string; weightPercent: number; mainLining: boolean;
    fibres: Array<{ fibreCode: string; percentage: number }>;
  }>;
  animalOriginPresence: 'present' | 'absent' | 'unknown';
  languageLabels: Array<{
    marketCode: string; languageCode: string; labelText: string;
    animalOriginStatementIncluded: boolean; operatorApproved: boolean;
  }>;
  economicOperator: { role: string; name: string; address: string };
  placement: {
    method: string; durable: boolean; easilyLegible: boolean; visible: boolean;
    accessible: boolean; securelyAttached: boolean; onlineBeforePurchase: boolean;
  };
  evidenceDocumentIds: string[]; notes: string;
}

export interface TextileFibreLabelReview {
  id: string; specificationId: string; reviewerId: string; reviewerName: string; reviewerEmail: string | null;
  reviewerRole: 'textile_label_reviewer';
  decision: 'approved_for_internal_artwork' | 'needs_information' | 'rejected';
  notes: string; inputSha256: string; resultSha256: string;
  evidenceSnapshot: Array<{ id: string; type: string; name: string; status: string; checksumSha256: string; fileSizeBytes: number }>;
  createdAt: string;
}

export interface TextileFibreLabelSpecification {
  id: string; shipmentId: string; specificationReference: string; revision: number;
  rulesetId: string; rulesetVersion: string; rulesetCoverage: 'limited' | 'complete';
  sourceManifestSha256: string; assessmentDate: string; input: TextileFibreLabelInput; inputSha256: string;
  result: {
    automatedStatus: 'needs_information' | 'specialist_review_required' | 'ready_for_label_review';
    euMarket: boolean; missingInputs: string[]; englishPreview: string;
    findings: Array<{ code: string; severity: 'blocker' | 'specialist' | 'warning' | 'info'; message: string; sourceArticle: string | null; path: string | null }>;
    sources: Array<{ id: string; title: string; url: string; version: string }>;
    disclaimer: string; resultSha256: string;
  };
  resultSha256: string; evidenceSnapshot: TextileFibreLabelReview['evidenceSnapshot'];
  automatedStatus: TextileFibreLabelSpecification['result']['automatedStatus'];
  artworkStatus: 'needs_information' | 'specialist_review_required' | 'label_review_required'
    | 'approved_for_internal_artwork' | 'evidence_review_required' | 'rejected' | 'superseded';
  staleEvidenceIds: string[]; createdBy: string; createdAt: string; latestReview: TextileFibreLabelReview | null;
}

export interface GpsrEconomicOperator {
  name: string; tradeName?: string; postalAddress: string; electronicAddress: string;
  contactPoint?: string; euEstablished: boolean;
}

export interface GpsrTechnicalFileInput {
  fileReference: string; assessmentDate: string; firstPlacedOnMarketDate: string;
  consumerProduct: boolean; placedOnEuMarket: boolean; marketCodes: string[];
  harmonisationCoverage: 'none' | 'partial' | 'full' | 'unknown'; applicableSectorRules: string[];
  product: {
    brand: string; name: string; model: string; type: string; batchNumber: string; serialNumber: string;
    otherIdentifier: string; description: string; essentialCharacteristics: string; composition: string;
    packagingDescription: string; productImageEvidenceId: string; packagingImageEvidenceId: string;
  };
  intendedUse: string; foreseeableMisuse: string; vulnerableGroups: string[];
  operators: { manufacturer: GpsrEconomicOperator; importer: GpsrEconomicOperator; responsiblePerson: GpsrEconomicOperator };
  risks: Array<{
    hazardId: string; hazardCategory: string; hazardDescription: string; affectedGroups: string[];
    foreseeableScenario: string; likelihood: number; severity: number; mitigation: string;
    residualLikelihood: number; residualSeverity: number; verificationEvidenceIds: string[];
  }>;
  standards: Array<{ reference: string; title: string; version: string; applicationExtent: 'full' | 'partial'; appliedParts: string }>;
  warnings: Array<{ marketCode: string; languageCode: string; text: string; location: 'product' | 'packaging' | 'accompanying_document' | 'online_offer'; operatorApproved: boolean }>;
  onlineOffer: { enabled: boolean; manufacturerDisplayed: boolean; responsiblePersonDisplayed: boolean;
    productImageDisplayed: boolean; identifiersDisplayed: boolean; warningsDisplayed: boolean; offerUrl: string };
  seriesProductionProcedure: string; complaintChannel: string; postMarketPlan: string;
  retentionUntil: string; evidenceDocumentIds: string[]; notes: string;
}

export interface GpsrTechnicalFileReview {
  id: string; technicalFileId: string; reviewerId: string; reviewerName: string; reviewerEmail: string | null;
  reviewerRole: 'product_safety_reviewer'; decision: 'approved_for_internal_release' | 'needs_information' | 'rejected';
  notes: string; inputSha256: string; resultSha256: string;
  evidenceSnapshot: Array<{ id: string; type: string; name: string; status: string; checksumSha256: string; fileSizeBytes: number }>;
  createdAt: string;
}

export interface GpsrTechnicalFile {
  id: string; shipmentId: string; fileReference: string; revision: number; rulesetId: string; rulesetVersion: string;
  rulesetCoverage: 'limited' | 'complete'; sourceManifestSha256: string; assessmentDate: string;
  firstPlacedOnMarketDate: string; retentionUntil: string; input: GpsrTechnicalFileInput; inputSha256: string;
  result: { automatedStatus: 'needs_information' | 'specialist_review_required' | 'ready_for_safety_review';
    minimumRetentionUntil: string; missingInputs: string[];
    findings: Array<{ code: string; severity: 'blocker' | 'specialist' | 'warning' | 'info'; message: string; sourceArticle: string | null; path: string | null }>;
    sources: Array<{ id: string; title: string; url: string; version: string; appliesFrom: string }>;
    disclaimer: string; resultSha256: string };
  resultSha256: string; evidenceSnapshot: GpsrTechnicalFileReview['evidenceSnapshot'];
  automatedStatus: GpsrTechnicalFile['result']['automatedStatus'];
  safetyFileStatus: 'needs_information' | 'specialist_review_required' | 'safety_review_required'
    | 'approved_for_internal_release' | 'evidence_review_required' | 'rejected' | 'superseded';
  staleEvidenceIds: string[]; createdBy: string; createdAt: string; latestReview: GpsrTechnicalFileReview | null;
}

export interface GpsrPostMarketEvent {
  id: string; shipmentId: string; technicalFileId: string;
  eventType: 'complaint' | 'safety_incident' | 'corrective_action' | 'recall' | 'safety_business_gateway_notification' | 'authority_request' | 'consumer_notice';
  eventReference: string; occurredAt: string; summary: string; severity: 'information' | 'minor' | 'serious' | 'death' | 'unknown';
  externalReference: string | null; evidenceDocumentId: string | null; evidenceSha256: string | null;
  evidenceFileSizeBytes: number | null; recorderId: string; recorderName: string; recorderEmail: string | null;
  metadata: Record<string, unknown>; createdAt: string; safetyBusinessGatewayNotificationRequired: boolean;
}

export interface ReachRestrictionAssessmentInput {
  entryNumber: string; scopeDecision: 'applies' | 'not_applies' | 'unknown'; scopeRationale: string;
  legalLimit: number | null; limitUnit: 'percent_w_w' | 'mg_kg' | 'mg_kg_material' | 'mg_kg_extracted' | '';
  measuredValue: number | null; prohibitedWhen: 'at_or_above_limit' | 'above_limit' | ''; testMethod: string;
  exemptionClaimed: boolean; exemptionRationale: string;
  evidenceDocumentIds: string[];
}
export interface ReachSubstanceInput {
  substanceName: string; casNumber: string; ecNumber: string; echaId: string;
  candidateListStatus: 'included' | 'not_included' | 'unknown'; candidateInclusionDate: string | null;
  concentrationPercentWw: number; annualTonnage: number | null; location: string;
  evidenceBasis: 'supplier_declaration' | 'sds' | 'laboratory_test' | 'calculation' | 'unknown';
  detectionLimit: number | null; detectionLimitUnit: string;
  safeUseInstructions: Array<{ marketCode: string; languageCode: string; text: string; operatorApproved: boolean }>;
  article7Exemption: 'none' | 'registered_for_use' | 'exposure_excluded' | '';
  article7ExemptionRationale: string; evidenceDocumentIds: string[];
  restrictionAssessments: ReachRestrictionAssessmentInput[];
}
export interface ReachSvhcDossierInput {
  dossierReference: string; assessmentDate: string; productReference: string; productName: string;
  articleCategory: string; consumerArticle: boolean; placedOnEuMarket: boolean; marketCodes: string[];
  euActorRole: string; articleLevelAssessmentConfirmed: boolean; candidateListSnapshotDate: string;
  candidateListEntryCount: number; reachConsolidatedDate: string;
  components: Array<{ componentReference: string; componentName: string; articleReference: string;
    homogeneousMaterialReference: string; materialName: string; materialLocation: string; substances: ReachSubstanceInput[] }>;
  supplierDeclarationEvidenceIds: string[]; notes: string;
}
export interface ReachSvhcReview {
  id: string; dossierId: string; reviewerId: string; reviewerName: string; reviewerEmail: string | null;
  reviewerRole: 'chemical_compliance_reviewer'; decision: 'approved_for_internal_release' | 'needs_information' | 'rejected';
  notes: string; inputSha256: string; resultSha256: string;
  evidenceSnapshot: Array<{ id: string; type: string; name: string; status: string; checksumSha256: string; fileSizeBytes: number }>;
  createdAt: string;
}
export interface ReachSvhcDossier {
  id: string; shipmentId: string; dossierReference: string; revision: number; rulesetId: string; rulesetVersion: string;
  rulesetCoverage: 'limited' | 'complete'; sourceManifestSha256: string; assessmentDate: string;
  candidateListSnapshotDate: string; reachConsolidatedDate: string; input: ReachSvhcDossierInput; inputSha256: string;
  result: { automatedStatus: 'needs_information' | 'specialist_review_required' | 'ready_for_chemical_review';
    missingInputs: string[]; findings: Array<{ code: string; severity: 'blocker' | 'specialist' | 'warning' | 'info'; message: string; sourceArticle: string | null; path: string | null }>;
    obligations: Array<{ code: string; componentReference: string; substanceName: string; responseDays?: number; annualTonnage?: number }>;
    sources: Array<{ id: string; title: string; url: string; version: string }>; disclaimer: string; resultSha256: string };
  resultSha256: string; evidenceSnapshot: ReachSvhcReview['evidenceSnapshot']; automatedStatus: ReachSvhcDossier['result']['automatedStatus'];
  releaseStatus: 'needs_information' | 'specialist_review_required' | 'chemical_review_required' | 'approved_for_internal_release'
    | 'evidence_review_required' | 'rejected' | 'superseded'; staleEvidenceIds: string[];
  createdBy: string; createdAt: string; latestReview: ReachSvhcReview | null;
}
export interface ReachObligationEvent {
  id: string; shipmentId: string; dossierId: string;
  eventType: 'supply_chain_communication' | 'consumer_request_received' | 'consumer_response_sent' | 'article7_notification'
    | 'scip_notification' | 'authority_request' | 'authority_response' | 'corrective_action';
  eventReference: string; occurredAt: string; responseDueAt: string | null; responseOverdue: boolean;
  summary: string; externalReference: string | null; evidenceDocumentId: string | null; evidenceSha256: string | null;
  evidenceFileSizeBytes: number | null; recorderId: string; recorderName: string; recorderEmail: string | null;
  metadata: Record<string, unknown>; createdAt: string;
}

export interface PcfCalculationSnapshot {
  id: string; productId: string; productReference: string; productName: string; version: number; latestVersion: number;
  calculatedAt: string; finalizedAt: string; canonicalInputHash: string; engineVersion: string;
  methodologyVersion: string; factorRegistryVersion: string; gwpBasis: string; reportedTotalKgCO2e: number | null;
  boundary: { includedStages?: string[]; excludedStages?: string[]; partialCfp?: boolean } | null;
  quality: Record<string, unknown> | null; uncertainty: Record<string, unknown> | null;
}
export interface PcfStudyInput {
  studyReference: string; studyDate: string; calculationSnapshotId: string; productReference: string; productName: string;
  reportingPeriodStart: string; reportingPeriodEnd: string; intendedApplication: string; intendedAudience: string;
  comparativeAssertion: boolean; functionalUnit: { quantity: number; unit: string; description: string };
  referenceFlow: { amount: number; unit: string; basis: string }; boundaryType: string; includedStages: string[];
  processMap: Array<{ processReference: string; processName: string; stage: string; included: boolean;
    dataSource: string; evidenceDocumentIds: string[] }>;
  excludedProcesses: Array<{ processName: string; rationale: string; estimatedImpactPercent: number }>;
  cutoff: { massPercent: number; energyPercent: number; environmentalSignificanceApplied: boolean; rationale: string };
  pcr: { status: 'applicable' | 'not_identified' | 'not_applicable'; name: string; publisher: string; version: string;
    validFrom: string | null; validTo: string | null; rationale: string };
  allocation: { required: boolean; method: 'physical' | 'economic' | 'mass' | 'energy' | 'other' | '';
    rationale: string; hierarchyJustification: string; sensitivityPerformed: boolean; sensitivitySummary: string };
  recyclingModel: { method: string; rationale: string }; dataQualityAssessment: string; dataImprovementPlan: string;
  uncertaintyAssessment: { method: 'qualitative' | 'rss_fallback' | 'monte_carlo'; parameter: string;
    scenario: string; model: string; sensitivityScenarios: string[] };
  landUseChangeMethod: string; biogenicCarbonTreatment: string; evidenceDocumentIds: string[];
  externalAssuranceRecordId: string | null; limitations: string; notes: string;
}
export interface PcfStudyReview {
  id: string; studyId: string; reviewerId: string; reviewerName: string; reviewerEmail: string | null;
  reviewerRole: 'pcf_practitioner_reviewer'; decision: 'approved_for_internal_report' | 'needs_information' | 'rejected';
  notes: string; inputSha256: string; resultSha256: string; calculationCanonicalInputHash: string;
  evidenceSnapshot: Array<{ id: string; type: string; name: string; status: string; checksumSha256: string; fileSizeBytes: number }>;
  createdAt: string;
}
export interface PcfStudy {
  id: string; shipmentId: string; productId: string; calculationSnapshotId: string; studyReference: string; revision: number;
  rulesetId: string; rulesetVersion: string; rulesetCoverage: 'limited' | 'complete'; sourceManifestSha256: string;
  studyDate: string; reportingPeriodStart: string; reportingPeriodEnd: string; calculationCanonicalInputHash: string;
  input: PcfStudyInput; inputSha256: string; resultSha256: string; evidenceSnapshot: PcfStudyReview['evidenceSnapshot'];
  automatedStatus: 'needs_information' | 'practitioner_review_required';
  result: { automatedStatus: PcfStudy['automatedStatus']; missingInputs: string[];
    findings: Array<{ code: string; severity: 'blocker' | 'specialist' | 'warning'; message: string; path: string | null }>;
    sources: Array<{ id: string; title: string; url: string; version: string }>;
    calculation: { snapshotId: string; snapshotVersion: number; canonicalInputHash: string; engineVersion: string;
      methodologyVersion: string; factorRegistryVersion: string; gwpBasis: string; contributionTermCount: number;
      factorCount: number; reportedTotalKgCO2e: number; reproducedTotalKgCO2e: number;
      gwpBreakdown: Record<string, unknown> | null; quality: Record<string, unknown> | null; uncertainty: Record<string, unknown> | null };
    assurance: { id: string; outcome: string; providerName: string; statementDate: string | null } | null;
    claimStatus: 'assurance_record_linked' | 'not_independently_verified'; disclaimer: string; resultSha256: string };
  studyStatus: 'needs_information' | 'practitioner_review_required' | 'approved_for_internal_report'
    | 'evidence_review_required' | 'calculation_superseded' | 'rejected' | 'superseded';
  staleEvidenceIds: string[]; createdBy: string; createdAt: string; latestReview: PcfStudyReview | null;
}

export type EnvironmentalClaimKind =
  | 'generic_environmental' | 'specific_environmental' | 'comparative' | 'future_performance'
  | 'sustainability_label' | 'offset_based_product_climate' | 'legal_requirement_feature' | 'other';

export interface EnvironmentalClaimInput {
  claimReference: string; exactClaimText: string; publicCommunication: boolean;
  channel: 'website' | 'product_label' | 'marketplace' | 'advertising' | 'sales_material' | 'report' | 'other';
  marketCodes: string[]; languageCode: string; communicationStart: string; communicationEnd: string | null;
  subjectType: 'product' | 'sku' | 'batch' | 'shipment' | 'brand' | 'company';
  subjectReference: string; scopeStatement: string; claimKind: EnvironmentalClaimKind;
  specificationText: string; claimScopeMode: 'entire_subject' | 'specific_aspect';
  actualCoverage: 'entire_subject' | 'aspect_only'; recognizedExcellentPerformance: boolean;
  methodology: { standard: string; version: string; pcr: string; calculationSha256: string; datasetReferences: string[]; factorReferences: string[] };
  comparison: { baseline: string; comparator: string; sameMethodAndScope: boolean };
  futureCommitment: { implementationPlanUrl: string; milestones: string[]; independentMonitoring: boolean };
  labelScheme: { schemeType: 'certification_scheme' | 'public_authority' | 'self_declared' | 'other'; schemeName: string; publicCriteriaUrl: string };
  limitations: string[]; exclusions: string[]; uncertaintyStatement: string; qualifiers: string[];
  updateTriggers: string[]; withdrawalTriggers: string[]; assuranceReference: string;
  evidenceDocumentIds: string[]; notes: string;
}

export interface EnvironmentalClaimReview {
  id: string; dossierId: string; reviewerId: string; reviewerName: string; reviewerEmail: string | null;
  reviewerRole: 'legal_claim_reviewer';
  decision: 'approved_for_publication' | 'needs_information' | 'rejected' | 'withdrawn';
  notes: string; inputSha256: string; resultSha256: string;
  evidenceSnapshot: Array<{ id: string; type: string; name: string; status: string; checksumSha256: string; fileSizeBytes: number; validTo: string | null }>;
  createdAt: string;
}

export interface EnvironmentalClaimDossier {
  id: string; shipmentId: string; claimReference: string; revision: number;
  rulesetId: string; rulesetVersion: string; rulesetCoverage: 'limited' | 'complete';
  sourceManifestSha256: string; communicationStart: string; communicationEnd: string | null;
  input: EnvironmentalClaimInput; inputSha256: string;
  result: {
    automatedStatus: 'blocked_prohibited' | 'needs_information' | 'ready_for_legal_review' | 'internal_draft';
    amendedRulesApply: boolean; euConsumerClaim: boolean; missingInputs: string[];
    findings: Array<{ code: string; severity: 'prohibited' | 'blocker' | 'warning' | 'info'; message: string; sourceId: string | null }>;
    sources: Array<{ id: string; title: string; url: string; version: string; appliesFrom: string }>;
    disclaimer: string; resultSha256: string;
  };
  resultSha256: string; evidenceSnapshot: EnvironmentalClaimReview['evidenceSnapshot'];
  automatedStatus: EnvironmentalClaimDossier['result']['automatedStatus'];
  publicationStatus: 'blocked_prohibited' | 'needs_information' | 'internal_draft' | 'legal_review_required'
    | 'evidence_review_required' | 'approved_scheduled' | 'approved_current' | 'expired' | 'withdrawn' | 'rejected' | 'superseded';
  staleEvidenceIds: string[]; createdBy: string; createdAt: string; latestReview: EnvironmentalClaimReview | null;
}

export interface ShipmentPackage {
  id: string;
  packageNumber: string;
  packageType: string;
  marksAndNumbers: string;
  containerId: string | null;
  containerNumber: string;
  sealNumber: string;
  parentPackageId: string | null;
  parentPackageNumber: string;
  sequenceNo: number | null;
  quantity: number;
  netWeightKg: number | null;
  grossWeightKg: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  weightMeasurementBasis: 'per_package' | 'group_total';
  dimensionMeasurementBasis: 'per_package' | 'group_total';
  contents: unknown[];
}

export interface ShipmentContainer {
  id: string;
  containerNumber: string;
  sealNumber: string;
  equipmentType: string;
  marksAndNumbers: string;
  tareWeightKg: number | null;
  maxGrossWeightKg: number | null;
  metadata: Record<string, unknown>;
}

export interface ShipmentExportDocument {
  id: string;
  shipmentId: string;
  reportId: string;
  type: ExportDocumentType;
  outputFormat: ExportOutputFormat | null;
  version: number;
  status: 'draft' | 'blocked' | 'ready' | 'issued' | 'superseded' | 'failed';
  reportStatus: string | null;
  downloadUrl: string | null;
  filename: string | null;
  fileSha256: string | null;
  requiredReviewerRole: 'export_operator' | 'warehouse_reviewer' | 'customs_declaration_reviewer' | 'eu_import_declaration_reviewer' | 'ics2_filing_reviewer' | 'origin_specialist_reviewer' | null;
  latestReview: ExportDocumentReview | null;
  readyToIssue: boolean;
  issuedAt: string | null;
}

export interface ExportDocumentReview {
  id: string;
  documentId: string;
  reviewerRole: 'export_operator' | 'warehouse_reviewer' | 'customs_declaration_reviewer' | 'eu_import_declaration_reviewer' | 'ics2_filing_reviewer' | 'origin_specialist_reviewer';
  decision: 'approved' | 'rejected' | 'changes_requested' | 'stale';
  originalDecision?: 'approved' | 'rejected' | 'changes_requested';
  notes: string;
  reviewerName: string;
  reviewerEmail: string | null;
  reviewedAt: string;
  stale?: boolean;
}

export interface ShipmentExportBundle {
  shipment: { id: string; referenceNumber: string; status: string; originCountry: string; destinationCountry: string };
  profile: ShipmentExportProfile | null;
  lines: ShipmentExportLine[];
  containers: ShipmentContainer[];
  packages: ShipmentPackage[];
  carrierDocuments: CarrierEvidenceDocument[];
  vnCustomsProfile: VnCustomsProfile | null;
  vnCustomsEvents: VnCustomsExternalEvent[];
  vnCustomsEvidence: Array<{
    id: string; type: string; name: string; status: string; checksumSha256: string | null;
    fileSizeBytes: number; validFrom: string | null; validTo: string | null;
    mimeType: string | null; uploadedAt: string; approvedAt: string | null; approvedBy: string | null;
  }>;
  euImportProfile: EuImportProfile | null;
  euImportLineDetails: EuImportLineDetail[];
  euImportEvents: EuImportExternalEvent[];
  euImportEvidence: Array<{
    id: string; type: string; name: string; status: string; checksumSha256: string | null;
    fileSizeBytes: number; validFrom: string | null; validTo: string | null;
    mimeType: string | null; uploadedAt: string; approvedAt: string | null; approvedBy: string | null;
  }>;
  ics2Profile: Ics2Profile | null;
  ics2Events: Ics2ExternalEvent[];
  ics2Evidence: Array<{
    id: string; type: string; name: string; status: string; checksumSha256: string | null;
    fileSizeBytes: number; validFrom: string | null; validTo: string | null;
    mimeType: string | null; uploadedAt: string; approvedAt: string | null; approvedBy: string | null;
  }>;
  originProfile: OriginProfile | null;
  documents: ShipmentExportDocument[];
}

export interface ExportReadiness {
  shipmentId: string;
  rulesetVersion: string;
  status: 'blocked' | 'internal_review' | 'ready_to_issue';
  documentCompleteness: number;
  documents: Array<{ type: ExportDocumentType; applicable: boolean; status: 'blocked' | 'ready' | 'not_applicable'; missingFields: string[]; messages: string[] }>;
  cbam: { applicable: boolean; status: string; matchedHsCodes: string[]; rulesetVersion: string };
}

