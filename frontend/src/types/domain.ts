export type SystemRole = 'ADMIN' | 'USER';
export type AccountStatus = 'ACTIVE' | 'DISABLED';
export type FarmRole = 'OWNER' | 'SUPERVISOR' | 'REVIEWER';
export type HealthStatus = 'HEALTHY' | 'ATTENTION' | 'WARNING' | 'CRITICAL';
export type PriorityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type CaseFollowUpStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'AWAITING_REINSPECT'
  | 'CLOSED'
  | 'REOPENED';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE';
export type FollowUpOutcome = 'IMPROVED' | 'UNCHANGED' | 'WORSENED' | 'REOPENED';
export type InspectionMethod = 'MANUAL_OBSERVATION' | 'PHONE' | 'DRONE';
export type OperationType = 'IRRIGATION' | 'FERTILIZATION' | 'PRUNING' | 'TREATMENT' | 'OTHER';

export interface FarmMembershipSummary {
  farmId: string;
  farmName: string;
  role: FarmRole;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  systemRole: SystemRole;
  status: AccountStatus;
  memberships: FarmMembershipSummary[];
}

export interface UserRecord extends Omit<AuthUser, 'memberships'> {
  createdAt: string;
  memberships: Array<{
    id: string;
    farmId: string;
    role: FarmRole;
    status: 'ACTIVE' | 'REVOKED';
    farm: { id: string; name: string };
  }>;
}

export interface FarmSummary {
  id: string;
  name: string;
  location: string;
  areaHectares: number | null;
  irrigationSystem: string | null;
  notes: string | null;
  ownerId: string;
  owner: { id: string; fullName: string; email: string };
  zonesCount: number;
  treesCount: number;
  inspectedTreesCount: number;
  coveragePercent: number;
  openCasesCount: number;
  totalCasesCount: number;
  inspectionsCount: number;
  updatedAt: string;
}

export interface ZoneRecord {
  id: string;
  farmId: string;
  code: string;
  name: string;
  areaSqm: string | number | null;
  soilType: string | null;
  farm: { id: string; name: string; location?: string };
  _count?: { trees: number; inspections: number; cases: number };
}

export interface TreeRecord {
  id: string;
  farmId: string;
  zoneId: string;
  treeCode: string;
  qrCode: string;
  rowLabel: string | null;
  positionInRow: string | null;
  variety: string | null;
  ageYears: string | number | null;
  growthStage: string | null;
  healthStatus: HealthStatus;
  farm: { id: string; name: string };
  zone: { id: string; code: string; name: string };
  _count?: { inspections: number; cases: number; operations: number };
}

export interface InspectionImageRecord {
  id: string;
  inspectionId: string;
  fileUrl: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  source: 'UPLOAD' | 'DRONE_IMPORT' | 'PHONE';
  qualityStatus: 'APPROVED' | 'NEEDS_RETAKE' | 'OUT_OF_SCOPE';
  qualityNotes: string | null;
  capturedAt: string;
}

export interface InspectionRecord {
  id: string;
  farmId: string;
  zoneId: string;
  treeId: string | null;
  method: InspectionMethod;
  observationText: string;
  symptoms: string[];
  severityEstimate: PriorityLevel | null;
  imageRef: string | null;
  capturedAt: string;
  status: 'DRAFT' | 'COMPLETED';
  farm: { id: string; name: string };
  zone: { id: string; code: string; name: string };
  tree: { id: string; treeCode: string; qrCode?: string; healthStatus: HealthStatus } | null;
  inspector: { id: string; fullName: string; email?: string };
  images?: InspectionImageRecord[];
  _count?: { cases: number };
}

export interface RecommendationRecord {
  id: string;
  actionText: string;
  reason: string;
  scientificSource: string;
  applicationConditions: string | null;
  priority: PriorityLevel;
  reviewStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  createdBy?: { id: string; fullName: string };
}

export interface TaskRecord {
  id: string;
  taskCode: string;
  farmId: string;
  caseId: string;
  assigneeId: string;
  title: string;
  instructions: string | null;
  dueDate: string;
  status: TaskStatus;
  completedAt: string | null;
  completionNotes: string | null;
  farm?: { id: string; name: string };
  case?: {
    id: string;
    caseCode: string;
    title: string;
    followUpStatus: CaseFollowUpStatus;
    tree?: { id: string; treeCode: string } | null;
  };
  assignee: { id: string; fullName: string; email?: string };
}

export interface FollowUpRecord {
  id: string;
  comparisonNotes: string;
  outcome: FollowUpOutcome;
  reviewedAt: string;
  reviewer: { id: string; fullName: string };
  beforeInspection?: { id: string; observationText: string; capturedAt: string } | null;
  afterInspection?: { id: string; observationText: string; capturedAt: string } | null;
}

export interface CaseRecord {
  id: string;
  caseCode: string;
  farmId: string;
  zoneId: string;
  treeId: string | null;
  inspectionId: string | null;
  title: string;
  description: string | null;
  sourceType: 'OBSERVATION' | 'INSPECTION' | 'ALERT';
  diagnosisRef: string | null;
  healthStatus: HealthStatus;
  priority: PriorityLevel;
  followUpStatus: CaseFollowUpStatus;
  openedAt: string;
  closedAt: string | null;
  closeReason: string | null;
  farm: { id: string; name: string; location?: string };
  zone: { id: string; code: string; name: string };
  tree: { id: string; treeCode: string; qrCode?: string; healthStatus?: HealthStatus } | null;
  inspection: {
    id: string;
    observationText: string;
    symptoms?: string[];
    method?: InspectionMethod;
    capturedAt: string;
  } | null;
  createdBy: { id: string; fullName: string };
  recommendations: RecommendationRecord[];
  tasks: TaskRecord[];
  followUps: FollowUpRecord[];
}

export interface SymptomGuideItem {
  code: string;
  label: string;
  scientificName: string;
  category: string;
  severityLevel: PriorityLevel;
  imageUrl: string;
  possibleCauses: string;
  fieldCheckHint: string;
  safeActionHint: string;
  observedCount?: number;
}

export interface ZoneBreakdownItem {
  id: string;
  farmId: string;
  code: string;
  name: string;
  farmName: string;
  areaSqm: number | null;
  soilType: string | null;
  treesCount: number;
  healthyTreesCount: number;
  inspectedTreesCount: number;
  coveragePercent: number;
  healthScorePercent: number;
  inspectionsCount: number;
  openCasesCount: number;
  latestSoilMoisturePct?: number | null;
  latestSoilPh?: number | null;
  latestSoilTempC?: number | null;
}

export interface DashboardSummary {
  generatedAt: string;
  metrics: {
    totalRegisteredUsers: number | null;
    totalFarms: number;
    totalZones: number;
    totalTrees: number;
    inspectedTreesCount: number;
    inspectionCoveragePercent: number;
    overallHealthPercent: number;
    totalInspections: number;
    openCasesCount: number;
    closedCasesCount: number;
    totalCasesCount: number;
    totalTasksCount: number;
    completedTasksCount: number;
    overdueTasksCount: number;
    unreadAlertsCount: number;
  };
  soilAndWeather?: {
    avgSoilMoisturePct: number | null;
    avgSoilPh: number | null;
    onlineSensorsCount: number;
    totalSensorsCount: number;
    currentWeather: {
      tempC: number;
      humidityPct: number;
      windSpeedKmh: number | null;
      rainProbPct: number;
      conditionText: string;
      observedAt: string;
    } | null;
    totalDroneMissions: number;
    activeDroneMissions: number;
    completedDroneMissions: number;
  };
  healthDistribution: {
    HEALTHY: number;
    ATTENTION: number;
    WARNING: number;
    CRITICAL: number;
  };
  ageDistribution: {
    young: number;
    medium: number;
    mature: number;
    unspecified: number;
  };
  sevenDayTrend: Array<{
    date: string;
    label: string;
    inspectionsCount: number;
    casesOpenedCount: number;
    healthScore: number;
  }>;
  diseaseAtlas: SymptomGuideItem[];
  zonesBreakdown: ZoneBreakdownItem[];
  spatialClusters?: Array<{
    zoneId: string;
    zoneCode: string;
    zoneName: string;
    openCasesCount: number;
    healthScorePercent: number;
    soilMoisturePct: number | null;
    clusterLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  }>;
  inspectionPriorities?: Array<{
    treeId: string;
    treeCode: string;
    zoneId: string;
    zoneCode: string;
    farmName: string;
    healthStatus: HealthStatus;
    casesCount: number;
    reason: string;
  }>;
  recentCases: CaseRecord[];
  recentTasks: TaskRecord[];
  recentObservations: InspectionRecord[];
  recentAlerts: AlertRecord[];
  recentActivities: Array<{
    id: string;
    action: string;
    resourceType: string;
    createdAt: string;
    actor: { id: string; fullName: string };
    farm: { id: string; name: string } | null;
  }>;
}

export interface ReportRecord {
  id: string;
  reportCode: string;
  version: number;
  title: string;
  createdAt: string;
  sharedCount?: number;
  lastSharedAt?: string | null;
  farm: { id: string; name: string; location: string };
  createdBy: { id: string; fullName: string };
  snapshotJson: Record<string, any>;
}

export interface EmailNotificationRecord {
  id: string;
  recipientEmail: string;
  recipientName: string | null;
  subject: string;
  bodyText: string;
  eventType: string;
  status: 'QUEUED' | 'SENT_SMTP' | 'SIMULATED_OUTBOX' | 'FAILED';
  providerMessageId: string | null;
  sentAt: string | null;
  createdAt: string;
  farm?: { id: string; name: string } | null;
  triggeredBy?: { id: string; fullName: string } | null;
}

export interface SensorReadingItem {
  id: string;
  farmId: string;
  zoneId: string;
  deviceId: string;
  soilMoisturePct: number | null;
  soilTempC: number | null;
  soilPh: number | null;
  soilEcUsCm: number | null;
  nitrogenPpm: number | null;
  phosphorusPpm: number | null;
  potassiumPpm: number | null;
  airTempC?: number | null;
  airHumidityPct?: number | null;
  qualityFlag: 'VALID' | 'STALE' | 'OUTLIER' | 'UNVERIFIED';
  notes: string | null;
  measuredAt: string;
  zone?: { id: string; code: string; name: string };
  device?: { id: string; deviceCode: string; name: string; depthCm?: number | null };
}

export interface SensorDeviceItem {
  id: string;
  farmId: string;
  zoneId: string;
  deviceCode: string;
  name: string;
  deviceType: 'SOIL_MULTI' | 'WEATHER_STATION' | 'IRRIGATION_FLOW';
  modelName: string | null;
  protocol: string | null;
  depthCm: number | null;
  batteryPct: number | null;
  status: 'ONLINE' | 'OFFLINE' | 'MAINTENANCE' | 'DISABLED';
  calibrationDate: string | null;
  lastSeenAt: string | null;
  farm: { id: string; name: string };
  zone: { id: string; code: string; name: string };
  latestReading: SensorReadingItem | null;
  _count?: { readings: number };
}

export interface WeatherRecordItem {
  id: string;
  farmId: string;
  recordType: 'OBSERVATION' | 'FORECAST';
  source: string;
  tempC: number;
  humidityPct: number;
  windSpeedKmh: number | null;
  rainProbPct: number | null;
  rainMm: number;
  conditionText: string;
  observedAt: string;
  farm?: { id: string; name: string };
}

export interface IrrigationGuidanceItem {
  zoneId: string;
  zoneCode: string;
  zoneName: string;
  farmId: string;
  status: 'IRRIGATE_RECOMMENDED' | 'OPTIMAL' | 'DELAY_RAIN' | 'CHECK_REQUIRED';
  actionTitle: string;
  reason: string;
  scientificBasis: string;
  soilMoisturePct: number | null;
  soilPh: number | null;
  soilTempC: number | null;
  soilEcUsCm: number | null;
  freshnessHours: number | null;
  qualityFlag: string;
  needsVerificationTask: boolean;
}

export interface SensorsOverview {
  summary: {
    totalDevices: number;
    onlineDevices: number;
    avgSoilMoisturePct: number | null;
    avgSoilPh: number | null;
    zonesNeedingCheck: number;
  };
  currentWeather: WeatherRecordItem | null;
  forecasts: WeatherRecordItem[];
  devices: SensorDeviceItem[];
  readings: SensorReadingItem[];
  irrigationGuidance: IrrigationGuidanceItem[];
}

export interface DroneMissionItem {
  id: string;
  missionCode: string;
  farmId: string;
  zoneId: string;
  droneModel: string;
  missionTitle: string;
  objective: string | null;
  altitudeMeters: number;
  batteryStartPct: number;
  gpsSatellites: number;
  windOk: boolean;
  preflightChecked: boolean;
  status: 'PLANNED' | 'PREFLIGHT_OK' | 'IN_FLIGHT' | 'COMPLETED' | 'ABORTED';
  progressPercent: number;
  capturedImagesCount: number;
  scheduledAt: string;
  startedAt: string | null;
  completedAt: string | null;
  notes: string | null;
  farm: { id: string; name: string };
  zone: { id: string; code: string; name: string };
  operator: { id: string; fullName: string };
}

export interface KnowledgeArticleItem {
  id: string;
  code: string;
  title: string;
  topic: string;
  crop: string;
  summary: string;
  content: string;
  scientificSource: string;
  version: number;
  approvalStatus: 'DRAFT' | 'APPROVED' | 'ARCHIVED';
  keywords: string[];
  imageUrl: string | null;
  approvedBy?: { id: string; fullName: string } | null;
  updatedAt: string;
}

export interface ChatMessageItem {
  id: string;
  role: 'USER' | 'ASSISTANT';
  messageText: string;
  citationsJson?: Array<{ code: string; title: string; source: string; type: string }> | null;
  createdAt: string;
}

export interface AlertRecord {
  id: string;
  title: string;
  reason: string;
  priority: PriorityLevel;
  status: 'UNREAD' | 'ACKNOWLEDGED' | 'ESCALATED';
  createdAt: string;
  acknowledgedAt: string | null;
  farm: { id: string; name: string };
  case: { id: string; caseCode: string; title: string; followUpStatus?: CaseFollowUpStatus } | null;
  acknowledgedBy?: { id: string; fullName: string } | null;
}

export const HEALTH_LABELS: Record<HealthStatus, string> = {
  HEALTHY: 'سليمة',
  ATTENTION: 'تحتاج انتباهًا',
  WARNING: 'تحذير',
  CRITICAL: 'حرجة',
};

export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  LOW: 'منخفضة',
  MEDIUM: 'متوسطة',
  HIGH: 'عالية',
  CRITICAL: 'حرجة',
};

export const CASE_STATUS_LABELS: Record<CaseFollowUpStatus, string> = {
  OPEN: 'مفتوحة',
  ASSIGNED: 'مسندة لمتابعة',
  IN_PROGRESS: 'قيد التنفيذ',
  AWAITING_REINSPECT: 'بانتظار إعادة المعاينة',
  CLOSED: 'مغلقة',
  REOPENED: 'أُعيد فتحها',
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  PENDING: 'مفتوحة',
  IN_PROGRESS: 'قيد التنفيذ',
  DONE: 'مكتملة',
};

export const OUTCOME_LABELS: Record<FollowUpOutcome, string> = {
  IMPROVED: 'تحسّن ملحوظ',
  UNCHANGED: 'لا تغيير',
  WORSENED: 'تدهور الحالة',
  REOPENED: 'إعادة فتح',
};

export const METHOD_LABELS: Record<InspectionMethod, string> = {
  MANUAL_OBSERVATION: 'ملاحظة ميدانية نصية',
  PHONE: 'فحص بالهاتف',
  DRONE: 'مسح جوي بالدرون',
};

export function matchDiseaseImage(text: string, symptoms: string[] = []): string {
  const combined = `${text} ${symptoms.join(' ')}`;
  if (combined.includes('اصفرار') || combined.includes('اخضرار')) return '/images/disease-yellowing.jpg';
  if (combined.includes('تبقّع') || combined.includes('تبقع') || combined.includes('تقرح')) return '/images/disease-canker.jpg';
  if (combined.includes('التفاف') || combined.includes('أنفاق') || combined.includes('صانعة')) return '/images/disease-leafminer.jpg';
  if (combined.includes('بسيلا') || combined.includes('قشرية') || combined.includes('عسلية') || combined.includes('حشرات')) return '/images/disease-psyllid.jpg';
  if (combined.includes('ذبول') || combined.includes('جفاف') || combined.includes('جذور')) return '/images/disease-wilting.jpg';
  return '/images/disease-healthy.jpg';
}
