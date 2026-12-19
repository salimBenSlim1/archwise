"use client";

import Image from "next/image";
import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Connection,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  BrainCircuit,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Code2,
  Database,
  FileJson2,
  GitBranch,
  Globe2,
  HardDrive,
  Layers3,
  Link2,
  Plus,
  RotateCcw,
  Server,
  Settings2,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  UsersRound,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import "@xyflow/react/dist/style.css";
import {
  type ArchitectureNode,
  type ComponentData,
  type ComponentKind,
  type EntityNode,
  type TrafficProfile,
  defaultTrafficProfile,
  initialArchitectureEdges,
  initialArchitectureNodes,
  initialEntityEdges,
  initialEntityNodes,
  simulateCapacity,
} from "@/lib/model";

type ViewTab = "architecture" | "data-model";
type SaveState = "saved" | "saving" | "unavailable";
type ProjectSnapshot = {
  version: 1;
  architectureNodes: ArchitectureNode[];
  architectureEdges: ReturnType<typeof useEdgesState>[0];
  entityNodes: EntityNode[];
  entityEdges: ReturnType<typeof useEdgesState>[0];
  traffic: TrafficProfile;
};

const COMPONENTS: {
  kind: ComponentKind;
  name: string;
  subtitle: string;
  icon: LucideIcon;
}[] = [
  { kind: "users", name: "Users", subtitle: "Clients & devices", icon: UsersRound },
  { kind: "cdn", name: "CDN", subtitle: "Edge delivery", icon: Globe2 },
  { kind: "load-balancer", name: "Load balancer", subtitle: "Traffic routing", icon: GitBranch },
  { kind: "api", name: "API server", subtitle: "Application compute", icon: Server },
  { kind: "cache", name: "Cache", subtitle: "In-memory store", icon: Zap },
  { kind: "database", name: "Database", subtitle: "Persistent storage", icon: Database },
  { kind: "queue", name: "Queue", subtitle: "Async processing", icon: Layers3 },
  { kind: "object-storage", name: "Object storage", subtitle: "Files & media", icon: HardDrive },
];

const DEFAULT_COMPONENT_DATA: Record<ComponentKind, Omit<ComponentData, "label">> = {
  users: {
    kind: "users",
    subtitle: "Browser & mobile",
    instances: 1,
    vcpu: 1,
    memoryGb: 1,
    readReplicas: 0,
  },
  cdn: {
    kind: "cdn",
    subtitle: "Static assets",
    instances: 1,
    vcpu: 2,
    memoryGb: 4,
    readReplicas: 0,
  },
  "load-balancer": {
    kind: "load-balancer",
    subtitle: "TLS · health checks",
    instances: 2,
    vcpu: 2,
    memoryGb: 4,
    readReplicas: 0,
  },
  api: {
    kind: "api",
    subtitle: "Stateless application",
    instances: 2,
    vcpu: 2,
    memoryGb: 4,
    readReplicas: 0,
  },
  cache: {
    kind: "cache",
    subtitle: "Hot data",
    instances: 1,
    vcpu: 2,
    memoryGb: 4,
    readReplicas: 0,
  },
  database: {
    kind: "database",
    subtitle: "Primary database",
    instances: 1,
    vcpu: 2,
    memoryGb: 8,
    readReplicas: 0,
  },
  queue: {
    kind: "queue",
    subtitle: "Async workloads",
    instances: 1,
    vcpu: 2,
    memoryGb: 4,
    readReplicas: 0,
  },
  "object-storage": {
    kind: "object-storage",
    subtitle: "Files & media",
    instances: 1,
    vcpu: 1,
    memoryGb: 1,
    readReplicas: 0,
  },
};

const ICONS: Record<ComponentKind, LucideIcon> = {
  users: UsersRound,
  cdn: Globe2,
  "load-balancer": GitBranch,
  api: Server,
  cache: Zap,
  database: Database,
  queue: Layers3,
  "object-storage": HardDrive,
};

const architectureNodeTypes: NodeTypes = { component: ComponentNode };
const entityNodeTypes: NodeTypes = { entity: EntityNodeView };
const STORAGE_KEY = "archworkbench.project.v1";

function ComponentNode({ data, selected }: NodeProps<ArchitectureNode>) {
  const Icon = ICONS[data.kind];

  return (
    <div className={`diagram-node component-node kind-${data.kind}${selected ? " is-selected" : ""}`}>
      <Handle type="target" id="in" position={Position.Left} className="flow-handle" />
      <Handle type="target" id="top" position={Position.Top} className="flow-handle" />
      <Handle type="source" id="out" position={Position.Right} className="flow-handle" />
      <Handle type="source" id="bottom" position={Position.Bottom} className="flow-handle" />
      <div className={`component-icon icon-${data.kind}`}>
        <Icon size={17} strokeWidth={1.8} />
      </div>
      <div className="component-copy">
        <strong>{data.label}</strong>
        <span>{data.subtitle}</span>
      </div>
      <div className="component-capacity">
        <span>{data.instances}×</span>
        <span>{data.vcpu} vCPU</span>
        <span>{data.memoryGb} GB</span>
      </div>
    </div>
  );
}

function EntityNodeView({ data, selected }: NodeProps<EntityNode>) {
  return (
    <div className={`diagram-node entity-node${selected ? " is-selected" : ""}`}>
      <div className="entity-node-head">
        <div className="entity-table-icon"><Database size={15} /></div>
        <strong>{data.name}</strong>
        <span className="entity-count">{data.fields.length} fields</span>
      </div>
      <div className="entity-fields">
        {data.fields.map((field, index) => (
          <div className="entity-field" key={`${index}-${field}`}>
            <Code2 size={12} />
            <span>{field}</span>
          </div>
        ))}
      </div>
      <div className="entity-note">{data.note}</div>
      <Handle type="target" id="in" position={Position.Left} className="flow-handle" />
      <Handle type="target" id="top" position={Position.Top} className="flow-handle" />
      <Handle type="source" id="out" position={Position.Right} className="flow-handle" />
      <Handle type="source" id="bottom" position={Position.Bottom} className="flow-handle" />
    </div>
  );
}

function NumberField({
  label,
  value,
  suffix,
  min = 0,
  max,
  onChange,
}: {
  label: string;
  value: number;
  suffix?: string;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="field-control">
      <span>{label}</span>
      <span className="number-input-wrap">
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(event) => onChange(Math.max(min, Number(event.target.value) || 0))}
        />
        {suffix && <small>{suffix}</small>}
      </span>
    </label>
  );
}

function RangeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="range-field">
      <span className="range-label">
        <span>{label}</span>
        <strong>{value}%</strong>
      </span>
      <input
        type="range"
        min="0"
        max="100"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="range-extremes"><span>0%</span><span>100%</span></span>
    </label>
  );
}

function SectionTitle({
  eyebrow,
  title,
  icon,
  action,
}: {
  eyebrow: string;
  title: string;
  icon: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="section-title">
      <div className="section-icon">{icon}</div>
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {action && <div className="section-action">{action}</div>}
    </div>
  );
}

function formatNumber(value: number, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(
    Number.isFinite(value) ? value : 0,
  );
}

const COMPONENT_KIND_SET = new Set<string>([
  "users",
  "cdn",
  "load-balancer",
  "api",
  "cache",
  "database",
  "queue",
  "object-storage",
]);
const MAX_IMPORT_ITEMS = 200;
const MAX_IMPORT_BYTES = 1_000_000;
const MAX_IMPORT_TEXT_LENGTH = 500;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isBoundedText(
  value: unknown,
  maximumLength = MAX_IMPORT_TEXT_LENGTH,
): value is string {
  return typeof value === "string" && value.length <= maximumLength;
}

function isIntegerBetween(value: unknown, minimum: number, maximum: number) {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= minimum &&
    value <= maximum
  );
}

function isPosition(value: unknown) {
  return (
    isRecord(value) &&
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    Math.abs(value.x) <= 1_000_000 &&
    Math.abs(value.y) <= 1_000_000
  );
}

function isArchitectureNode(value: unknown): value is ArchitectureNode {
  if (!isRecord(value) || !isRecord(value.data)) return false;
  const data = value.data;
  return (
    isBoundedText(value.id, 100) &&
    value.id.length > 0 &&
    value.type === "component" &&
    isPosition(value.position) &&
    isBoundedText(data.label) &&
    isBoundedText(data.subtitle) &&
    typeof data.kind === "string" &&
    COMPONENT_KIND_SET.has(data.kind) &&
    isIntegerBetween(data.instances, 1, 10_000) &&
    isFiniteNumber(data.vcpu) &&
    data.vcpu > 0 &&
    data.vcpu <= 1_024 &&
    isFiniteNumber(data.memoryGb) &&
    data.memoryGb > 0 &&
    data.memoryGb <= 1_000_000 &&
    isIntegerBetween(data.readReplicas, 0, 10_000)
  );
}

function isEntityNode(value: unknown): value is EntityNode {
  if (!isRecord(value) || !isRecord(value.data)) return false;
  const data = value.data;
  return (
    isBoundedText(value.id, 100) &&
    value.id.length > 0 &&
    value.type === "entity" &&
    isPosition(value.position) &&
    isBoundedText(data.name, 100) &&
    isBoundedText(data.note) &&
    Array.isArray(data.fields) &&
    data.fields.length <= 100 &&
    data.fields.every((field) => isBoundedText(field, 200))
  );
}

function isEdgeList(value: unknown) {
  return (
    Array.isArray(value) &&
    value.length <= MAX_IMPORT_ITEMS &&
    value.every(
      (edge) =>
        isRecord(edge) &&
        isBoundedText(edge.id, 100) &&
        edge.id.length > 0 &&
        isBoundedText(edge.source, 100) &&
        edge.source.length > 0 &&
        isBoundedText(edge.target, 100) &&
        edge.target.length > 0,
    )
  );
}

function isTrafficProfile(value: unknown): value is TrafficProfile {
  return (
    isRecord(value) &&
    isFiniteNumber(value.peakConcurrentUsers) &&
    value.peakConcurrentUsers >= 0 &&
    value.peakConcurrentUsers <= 1_000_000_000 &&
    isFiniteNumber(value.requestsPerUserMinute) &&
    value.requestsPerUserMinute >= 0 &&
    value.requestsPerUserMinute <= 10_000 &&
    isFiniteNumber(value.readRatio) &&
    value.readRatio >= 0 &&
    value.readRatio <= 100 &&
    isFiniteNumber(value.cacheHitRatio) &&
    value.cacheHitRatio >= 0 &&
    value.cacheHitRatio <= 100
  );
}

function isProjectSnapshot(value: unknown): value is ProjectSnapshot {
  return (
    isRecord(value) &&
    value.version === 1 &&
    Array.isArray(value.architectureNodes) &&
    value.architectureNodes.length <= MAX_IMPORT_ITEMS &&
    value.architectureNodes.every(isArchitectureNode) &&
    isEdgeList(value.architectureEdges) &&
    Array.isArray(value.entityNodes) &&
    value.entityNodes.length <= MAX_IMPORT_ITEMS &&
    value.entityNodes.every(isEntityNode) &&
    isEdgeList(value.entityEdges) &&
    isTrafficProfile(value.traffic)
  );
}

export default function Workbench() {
  const [tab, setTab] = useState<ViewTab>("architecture");
  const [architectureNodes, setArchitectureNodes, onArchitectureNodesChange] =
    useNodesState<ArchitectureNode>(initialArchitectureNodes);
  const [architectureEdges, setArchitectureEdges, onArchitectureEdgesChange] =
    useEdgesState(initialArchitectureEdges);
  const [entityNodes, setEntityNodes, onEntityNodesChange] =
    useNodesState<EntityNode>(initialEntityNodes);
  const [entityEdges, setEntityEdges, onEntityEdgesChange] =
    useEdgesState(initialEntityEdges);
  const [traffic, setTraffic] = useState<TrafficProfile>(defaultTrafficProfile);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("saving");
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [advisorText, setAdvisorText] = useState("");
  const [advisorNotice, setAdvisorNotice] = useState("");
  const [advisorError, setAdvisorError] = useState("");
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const importInput = useRef<HTMLInputElement>(null);

  const results = useMemo(
    () => simulateCapacity(architectureNodes, traffic),
    [architectureNodes, traffic],
  );
  const advisorItems = useMemo(
    () =>
      advisorText
        .replace(/\s+-\s+(?=[A-Z])/g, "\n")
        .split(/\r?\n/)
        .map((line) => line.replace(/^\s*[-*]\s*/, "").trim())
        .filter(Boolean),
    [advisorText],
  );
  const headroomFactor =
    results.incomingRps > 0 && Number.isFinite(results.systemCapacityRps)
      ? results.systemCapacityRps / results.incomingRps
      : null;
  const utilizationText = Number.isFinite(results.utilization)
    ? `${formatNumber(results.utilization * 100)}%`
    : "Unavailable";
  const selectedArchitectureNode = architectureNodes.find((node) => node.id === selectedId);
  const selectedEntityNode = entityNodes.find((node) => node.id === selectedId);
  const selectedComponent = selectedArchitectureNode?.data;
  const activeNodes = tab === "architecture" ? architectureNodes : entityNodes;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (isProjectSnapshot(parsed)) {
            setArchitectureNodes(parsed.architectureNodes);
            setArchitectureEdges(parsed.architectureEdges);
            setEntityNodes(parsed.entityNodes);
            setEntityEdges(parsed.entityEdges);
            setTraffic(parsed.traffic);
          } else {
            setToast("Saved project data was invalid. A fresh sample is ready.");
          }
        }
      } catch (error) {
        console.error("Could not load the saved architecture project.", error);
        setToast("Could not read the saved project from this browser.");
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [setArchitectureEdges, setArchitectureNodes, setEntityEdges, setEntityNodes]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      try {
        const snapshot: ProjectSnapshot = {
          version: 1,
          architectureNodes,
          architectureEdges,
          entityNodes,
          entityEdges,
          traffic,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
        setSaveState("saved");
      } catch (error) {
        console.error("Could not save the architecture project in this browser.", error);
        setSaveState("unavailable");
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    architectureEdges,
    architectureNodes,
    entityEdges,
    entityNodes,
    hydrated,
    traffic,
  ]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleArchitectureConnect = useCallback(
    (connection: Connection) =>
      setArchitectureEdges((edges) =>
        addEdge({ ...connection, type: "smoothstep" }, edges),
      ),
    [setArchitectureEdges],
  );
  const handleEntityConnect = useCallback(
    (connection: Connection) =>
      setEntityEdges(
        (edges) =>
          addEdge(
            {
              ...connection,
              type: "smoothstep",
              label: "1 : many",
              markerEnd: { type: MarkerType.ArrowClosed },
            },
            edges,
          ),
      ),
    [setEntityEdges],
  );

  function addComponent(kind: ComponentKind) {
    const componentName = COMPONENTS.find((item) => item.kind === kind)?.name ?? "Component";
    const id = `component-${crypto.randomUUID()}`;
    const count = architectureNodes.length;
    const data: ComponentData = {
      ...DEFAULT_COMPONENT_DATA[kind],
      label: componentName,
    };
    setArchitectureNodes((nodes) => [
      ...nodes,
      {
        id,
        type: "component",
        position: { x: 140 + (count % 3) * 230, y: 95 + Math.floor(count / 3) * 180 },
        data,
      },
    ]);
    setSelectedId(id);
    setAddMenuOpen(false);
  }

  function addEntity() {
    const id = `entity-${crypto.randomUUID()}`;
    const count = entityNodes.length;
    setEntityNodes((nodes) => [
      ...nodes,
      {
        id,
        type: "entity",
        position: { x: 120 + (count % 3) * 320, y: 100 + Math.floor(count / 3) * 260 },
        data: {
          name: "new_table",
          fields: ["id  ·  uuid  ·  PK", "created_at  ·  timestamp"],
          note: "Add a short description",
        },
      },
    ]);
    setSelectedId(id);
  }

  function updateComponent(patch: Partial<ComponentData>) {
    if (!selectedId) return;
    setArchitectureNodes((nodes) =>
      nodes.map((node) =>
        node.id === selectedId ? { ...node, data: { ...node.data, ...patch } } : node,
      ),
    );
  }

  function updateEntity(patch: Partial<EntityNode["data"]>) {
    if (!selectedId) return;
    setEntityNodes((nodes) =>
      nodes.map((node) =>
        node.id === selectedId ? { ...node, data: { ...node.data, ...patch } } : node,
      ),
    );
  }

  function deleteSelected() {
    if (!selectedId) return;
    if (tab === "architecture") {
      setArchitectureNodes((nodes) => nodes.filter((node) => node.id !== selectedId));
      setArchitectureEdges((edges) =>
        edges.filter((edge) => edge.source !== selectedId && edge.target !== selectedId),
      );
    } else {
      setEntityNodes((nodes) => nodes.filter((node) => node.id !== selectedId));
      setEntityEdges((edges) =>
        edges.filter((edge) => edge.source !== selectedId && edge.target !== selectedId),
      );
    }
    setSelectedId(null);
  }

  function exportProject() {
    const snapshot: ProjectSnapshot = {
      version: 1,
      architectureNodes,
      architectureEdges,
      entityNodes,
      entityEdges,
      traffic,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "architecture-workbench.json";
    link.click();
    URL.revokeObjectURL(url);
    setToast("Project exported as JSON.");
  }

  function importProject(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setToast("That file is too large to be a project export.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        if (!isProjectSnapshot(parsed)) {
          setToast("That file is not a supported Architecture Workbench project.");
          return;
        }
        setArchitectureNodes(parsed.architectureNodes);
        setArchitectureEdges(parsed.architectureEdges);
        setEntityNodes(parsed.entityNodes);
        setEntityEdges(parsed.entityEdges);
        setTraffic(parsed.traffic);
        setSelectedId(null);
        setToast("Project imported.");
      } catch (error) {
        console.error("Could not import the selected project file.", error);
        setToast("The selected file could not be read as project JSON.");
      } finally {
        event.target.value = "";
      }
    };
    reader.onerror = () => {
      setToast("The selected file could not be read.");
    };
    reader.readAsText(file);
  }

  function resetProject() {
    setArchitectureNodes(initialArchitectureNodes);
    setArchitectureEdges(initialArchitectureEdges);
    setEntityNodes(initialEntityNodes);
    setEntityEdges(initialEntityEdges);
    setTraffic(defaultTrafficProfile);
    setSelectedId(null);
    setAdvisorText("");
    setAdvisorNotice("");
    setAdvisorError("");
    setToast("Sample architecture restored.");
  }

  async function askAdvisor() {
    setAdvisorLoading(true);
    setAdvisorError("");
    setAdvisorText("");
    setAdvisorNotice("");
    try {
      const response = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          traffic,
          result: results,
          connections: architectureEdges.map(({ source, target, label }) => ({
            source: architectureNodes.find((node) => node.id === source)?.data.label ?? source,
            target: architectureNodes.find((node) => node.id === target)?.data.label ?? target,
            label,
          })),
          components: architectureNodes.map(({ data }) => ({
            label: data.label,
            kind: data.kind,
            ...(data.kind === "api" || data.kind === "database"
              ? { instances: data.instances, vcpu: data.vcpu }
              : {}),
            ...(data.kind === "database" ? { readReplicas: data.readReplicas } : {}),
          })),
        }),
      });
      const body: { advice?: string; error?: string; notice?: string } = await response.json();
      if (!response.ok) {
        throw new Error(body.error ?? "The architecture advisor request failed.");
      }
      if (!body.advice) {
        throw new Error("The architecture advisor returned an empty response.");
      }
      setAdvisorText(body.advice);
      setAdvisorNotice(body.notice ?? "");
    } catch (error) {
      setAdvisorError(
        error instanceof Error ? error.message : "The architecture advisor could not respond.",
      );
    } finally {
      setAdvisorLoading(false);
    }
  }

  const bottleneckLabel = results.bottleneck;
  const selectedEntity = selectedEntityNode?.data;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Archwise home">
          <Image
            className="brand-logo-full"
            src="/archwise-logo.svg"
            alt=""
            width={152}
            height={36}
          />
          <Image
            className="brand-logo-mark"
            src="/archwise-mark.svg"
            alt=""
            width={31}
            height={31}
          />
          <span className="brand-badge">BETA</span>
        </a>

        <div className="workspace-picker">
          <div className="workspace-avatar">S</div>
          <div className="workspace-copy">
            <strong>Studio workspace</strong>
            <span>Local workspace</span>
          </div>
          <ChevronDown size={15} />
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Workspace">
          <button
            className={`nav-item${tab === "architecture" ? " active" : ""}`}
            onClick={() => { setTab("architecture"); setSelectedId(null); }}
          >
            <Layers3 size={16} />
            <span>Architecture</span>
          </button>
          <button
            className={`nav-item${tab === "data-model" ? " active" : ""}`}
            onClick={() => { setTab("data-model"); setSelectedId(null); }}
          >
            <Database size={16} />
            <span>Data model</span>
          </button>
          <button className="nav-item muted-nav" onClick={() => setToast("Scenario comparison is coming soon.")}>
            <Activity size={16} />
            <span>Scenarios</span>
            <span className="coming-soon">SOON</span>
          </button>
        </nav>

        <div className="sidebar-divider" />
        <div className="sidebar-section-label">PROJECT</div>
        <div className="project-list-item">
          <span className="project-dot" />
          <span>Commerce platform</span>
          <ChevronRight size={14} />
        </div>
        <button className="new-project-button" onClick={resetProject}>
          <RotateCcw size={14} />
          <span>Restore sample project</span>
        </button>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <CircleHelp size={16} />
            <span>Capacity is an estimate</span>
            <span className="help-dot" />
          </div>
          <div className="profile-row">
            <div className="profile-avatar">A</div>
            <div className="profile-copy"><strong>Architect</strong><span>Local workspace</span></div>
            <Settings2 size={16} />
          </div>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Projects</span><ChevronRight size={14} /><strong>Commerce platform</strong>
            <span className="private-pill"><Shield size={11} /> PRIVATE</span>
          </div>
          <div className="topbar-actions">
            <div className={`save-indicator save-${saveState}`}>
              {saveState === "saved" ? <Check size={13} /> : <span className="save-spinner" />}
              {saveState === "saved" ? "Saved locally" : saveState === "saving" ? "Saving…" : "Local save unavailable"}
            </div>
            <button className="icon-button" title="Import project JSON" onClick={() => importInput.current?.click()}>
              <Upload size={16} />
            </button>
            <input ref={importInput} className="visually-hidden" type="file" accept=".json,application/json" onChange={importProject} />
            <button className="button button-outline top-export" onClick={exportProject}>
              <ArrowDownToLine size={15} /> Export
            </button>
            <button className="avatar-stack" title="Sharing is coming soon"><span>A</span><Plus size={12} /></button>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="breadcrumbs small-breadcrumbs">
                <span>WORKSPACE</span><ChevronRight size={12} /><span>COMMERCE PLATFORM</span>
              </div>
              <h1>{tab === "architecture" ? "Architecture canvas" : "Data model"}</h1>
              <p>
                {tab === "architecture"
                  ? "Map your services, size your infrastructure, understand the trade-offs."
                  : "Design your core entities and connect the relationships between them."}
              </p>
            </div>
            <div className="heading-actions">
              <button className="button button-outline" onClick={resetProject}><RotateCcw size={14} /> Reset</button>
              {tab === "architecture" ? (
                <div className="add-menu-wrap">
                  <button className="button button-primary" onClick={() => setAddMenuOpen((open) => !open)}>
                    <Plus size={16} /> Add component <ChevronDown size={14} />
                  </button>
                  {addMenuOpen && (
                    <div className="add-menu">
                      <div className="add-menu-label">ADD TO CANVAS</div>
                      {COMPONENTS.map(({ kind, name, subtitle, icon: Icon }) => (
                        <button key={kind} onClick={() => addComponent(kind)}>
                          <span className={`menu-icon menu-icon-${kind}`}><Icon size={15} /></span>
                          <span><strong>{name}</strong><small>{subtitle}</small></span>
                          <Plus size={14} className="menu-plus" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <button className="button button-primary" onClick={addEntity}><Plus size={16} /> Add table</button>
              )}
            </div>
          </div>

          <div className={`workbench-grid${tab === "data-model" ? " schema-mode" : ""}`}>
            <section className="canvas-card">
              <div className="canvas-toolbar">
                <div className="canvas-tabs">
                  <button className={tab === "architecture" ? "selected" : ""} onClick={() => { setTab("architecture"); setSelectedId(null); }}>
                    <Layers3 size={14} /> System design
                  </button>
                  <button className={tab === "data-model" ? "selected" : ""} onClick={() => { setTab("data-model"); setSelectedId(null); }}>
                    <Database size={14} /> Data model
                  </button>
                </div>
                <div className="canvas-toolbar-right">
                  <span className="live-dot" />{activeNodes.length} {tab === "architecture" ? "components" : "tables"}
                  <span className="toolbar-divider" />
                  <button className="toolbar-icon-button" title="Export project" onClick={exportProject}><FileJson2 size={15} /></button>
                </div>
              </div>
              <div className="flow-area">
                {tab === "architecture" ? (
                  <ReactFlow<ArchitectureNode>
                    nodes={architectureNodes}
                    edges={architectureEdges}
                    onNodesChange={onArchitectureNodesChange}
                    onEdgesChange={onArchitectureEdgesChange}
                    onConnect={handleArchitectureConnect}
                    onSelectionChange={({ nodes }) => setSelectedId(nodes[0]?.id ?? null)}
                    nodeTypes={architectureNodeTypes}
                    fitView
                    fitViewOptions={{ padding: 0.18 }}
                    minZoom={0.25}
                    maxZoom={1.4}
                    deleteKeyCode={["Backspace", "Delete"]}
                    defaultEdgeOptions={{ type: "smoothstep" }}
                    proOptions={{ hideAttribution: true }}
                  >
                    <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#dce2eb" />
                    <Controls position="bottom-left" showInteractive={false} />
                    <MiniMap
                      position="bottom-right"
                      pannable
                      zoomable
                      nodeColor={(node) => {
                        const kind = (node.data as ComponentData).kind;
                        return kind === "database" ? "#a99af7" : kind === "api" ? "#8ab8fc" : "#b9c9de";
                      }}
                    />
                  </ReactFlow>
                ) : (
                  <ReactFlow<EntityNode>
                    nodes={entityNodes}
                    edges={entityEdges}
                    onNodesChange={onEntityNodesChange}
                    onEdgesChange={onEntityEdgesChange}
                    onConnect={handleEntityConnect}
                    onSelectionChange={({ nodes }) => setSelectedId(nodes[0]?.id ?? null)}
                    nodeTypes={entityNodeTypes}
                    fitView
                    fitViewOptions={{ padding: 0.2 }}
                    minZoom={0.25}
                    maxZoom={1.4}
                    deleteKeyCode={["Backspace", "Delete"]}
                    defaultEdgeOptions={{ type: "smoothstep", markerEnd: { type: MarkerType.ArrowClosed } }}
                    proOptions={{ hideAttribution: true }}
                  >
                    <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#dce2eb" />
                    <Controls position="bottom-left" showInteractive={false} />
                    <MiniMap position="bottom-right" pannable zoomable nodeColor="#ad9df6" />
                  </ReactFlow>
                )}
                <div className="canvas-hint">
                  <Link2 size={13} />
                  {tab === "architecture"
                    ? "Drag to arrange · Connect handles to map traffic flow"
                    : "Drag to arrange · Connect tables to define relationships"}
                </div>
              </div>
              {tab === "architecture" && (
                <div className="canvas-footnote">
                  <span className="footnote-icon"><CircleHelp size={14} /></span>
                  <span>Estimates use simplified assumptions. Validate with load tests before production.</span>
                  <span className="footnote-model">MODEL v0.1</span>
                </div>
              )}
            </section>

            <aside className="inspector">
              {tab === "architecture" ? (
                <>
                  <div className="inspector-section">
                    <SectionTitle eyebrow="LIVE SIMULATION" title="Traffic profile" icon={<Activity size={16} />} />
                    <p className="section-description">Adjust the expected peak workload to see your design respond.</p>
                    <div className="profile-fields">
                      <NumberField
                        label="Peak concurrent users"
                        value={traffic.peakConcurrentUsers}
                        suffix="users"
                        onChange={(value) => setTraffic((current) => ({ ...current, peakConcurrentUsers: value }))}
                      />
                      <NumberField
                        label="Requests per user / min"
                        value={traffic.requestsPerUserMinute}
                        suffix="req/min"
                        min={1}
                        max={600}
                        onChange={(value) => setTraffic((current) => ({ ...current, requestsPerUserMinute: value }))}
                      />
                      <RangeField
                        label="Read traffic"
                        value={traffic.readRatio}
                        onChange={(value) => setTraffic((current) => ({ ...current, readRatio: value }))}
                      />
                      <RangeField
                        label={`Cache hit rate${architectureNodes.some((node) => node.data.kind === "cache") ? "" : " · no cache"}`}
                        value={traffic.cacheHitRatio}
                        onChange={(value) => setTraffic((current) => ({ ...current, cacheHitRatio: value }))}
                      />
                    </div>
                  </div>

                  <div className="inspector-divider" />

                  <div className="inspector-section component-inspector">
                    <SectionTitle
                      eyebrow="CONFIGURATION"
                      title={selectedComponent ? "Selected component" : "Select a component"}
                      icon={<Settings2 size={16} />}
                      action={selectedComponent ? <button className="delete-button" title="Delete component" onClick={deleteSelected}><Trash2 size={14} /></button> : undefined}
                    />
                    {selectedComponent ? (
                      <div className="config-fields">
                        <label className="field-control">
                          <span>Component name</span>
                          <input className="text-input" value={selectedComponent.label} onChange={(event) => updateComponent({ label: event.target.value })} />
                        </label>
                        <NumberField label="Instances" value={selectedComponent.instances} suffix="nodes" min={1} onChange={(value) => updateComponent({ instances: value })} />
                        <div className="config-inline">
                          <NumberField label="vCPU / node" value={selectedComponent.vcpu} suffix="cores" min={1} onChange={(value) => updateComponent({ vcpu: value })} />
                          <NumberField label="Memory / node" value={selectedComponent.memoryGb} suffix="GB" min={1} onChange={(value) => updateComponent({ memoryGb: value })} />
                        </div>
                        {selectedComponent.kind === "database" && (
                          <NumberField label="Read replicas" value={selectedComponent.readReplicas} suffix="replicas" onChange={(value) => updateComponent({ readReplicas: value })} />
                        )}
                        <div className="config-hint"><CircleHelp size={13} />Hardware changes update the capacity estimate instantly.</div>
                      </div>
                    ) : (
                      <div className="empty-selection">
                        <span className="empty-selection-icon"><Server size={17} /></span>
                        <p>Select any node on the canvas to configure its compute and memory.</p>
                      </div>
                    )}
                  </div>

                </>
              ) : (
                <>
                  <div className="inspector-section">
                    <SectionTitle eyebrow="SCHEMA OVERVIEW" title="Commerce data" icon={<Database size={16} />} />
                    <p className="section-description">A small relational model for accounts, orders, and inventory.</p>
                    <div className="schema-summary">
                      <div><span>Tables</span><strong>{entityNodes.length}</strong></div>
                      <div><span>Relationships</span><strong>{entityEdges.length}</strong></div>
                      <div><span>Fields</span><strong>{entityNodes.reduce((total, node) => total + node.data.fields.length, 0)}</strong></div>
                    </div>
                    <div className="schema-tip"><Shield size={14} /><span>Drag between handles to add a relationship. Select a table to edit its fields.</span></div>
                  </div>
                  <div className="inspector-divider" />
                  <div className="inspector-section component-inspector">
                    <SectionTitle
                      eyebrow="TABLE DESIGN"
                      title={selectedEntity ? "Selected table" : "Select a table"}
                      icon={<Code2 size={16} />}
                      action={selectedEntity ? <button className="delete-button" title="Delete table" onClick={deleteSelected}><Trash2 size={14} /></button> : undefined}
                    />
                    {selectedEntity ? (
                      <div className="config-fields">
                        <label className="field-control">
                          <span>Table name</span>
                          <input className="text-input" value={selectedEntity.name} onChange={(event) => updateEntity({ name: event.target.value })} />
                        </label>
                        <label className="field-control">
                          <span>Columns <small className="inline-hint">one per line · name · type · key</small></span>
                          <textarea
                            className="text-input field-textarea"
                            value={selectedEntity.fields.join("\n")}
                            onChange={(event) => updateEntity({ fields: event.target.value.split("\n") })}
                            rows={6}
                            spellCheck={false}
                          />
                        </label>
                        <label className="field-control">
                          <span>Purpose</span>
                          <input className="text-input" value={selectedEntity.note} onChange={(event) => updateEntity({ note: event.target.value })} />
                        </label>
                        <div className="config-hint"><CircleHelp size={13} />Example: <code>email · varchar · unique</code></div>
                      </div>
                    ) : (
                      <div className="empty-selection">
                        <span className="empty-selection-icon"><Database size={17} /></span>
                        <p>Select a table on the canvas to edit its name, columns, and purpose.</p>
                      </div>
                    )}
                  </div>
                  <div className="schema-export-card">
                    <div className="schema-export-icon"><FileJson2 size={16} /></div>
                    <div><strong>Portable project</strong><span>Export your schema and system as JSON.</span></div>
                    <button onClick={exportProject} title="Export project"><ArrowDownToLine size={15} /></button>
                  </div>
                </>
              )}
            </aside>

            {tab === "architecture" && (
              <section className="architecture-review-panel" aria-labelledby="review-title">
                <div className="review-panel-header">
                  <div className="review-heading">
                    <span className="review-heading-icon"><Sparkles size={18} /></span>
                    <div>
                      <div className="review-eyebrow">AI ARCHITECTURE REVIEW <span>GROQ</span></div>
                      <h2 id="review-title">How will this design handle your traffic?</h2>
                      <p>Plain-language guidance based on your diagram and capacity estimate.</p>
                    </div>
                  </div>
                  <button className="review-run-button" onClick={askAdvisor} disabled={advisorLoading}>
                    {advisorLoading ? <span className="save-spinner" /> : <BrainCircuit size={16} />}
                    {advisorLoading ? "Reviewing your design…" : advisorText ? "Refresh review" : "Review architecture"}
                    {!advisorLoading && <ArrowRight size={15} />}
                  </button>
                </div>

                <div className="review-metrics">
                  <article className="review-metric">
                    <span className="review-metric-label"><Zap size={13} /> Projected peak</span>
                    <strong>{formatNumber(results.incomingRps)} <small>RPS</small></strong>
                    <span className="review-metric-detail">{formatNumber(traffic.peakConcurrentUsers)} concurrent users</span>
                  </article>
                  <article className="review-metric">
                    <span className="review-metric-label"><UsersRound size={13} /> Estimated user ceiling</span>
                    <strong>~{formatNumber(results.supportedConcurrentUsers)} <small>users</small></strong>
                    <span className="review-metric-detail">At {formatNumber(traffic.requestsPerUserMinute)} requests / min each</span>
                  </article>
                  <article className="review-metric">
                    <span className="review-metric-label"><Activity size={13} /> Modeled headroom</span>
                    <strong>{headroomFactor === null ? "—" : `${formatNumber(headroomFactor, 1)}×`}</strong>
                    <span className="review-metric-detail">{utilizationText} of estimated capacity in use</span>
                  </article>
                  <article className="review-metric review-metric-bottleneck">
                    <span className="review-metric-label"><GitBranch size={13} /> Limiting tier</span>
                    <strong>{bottleneckLabel}</strong>
                    <span className="review-metric-detail">Lowest capacity represented in this model</span>
                  </article>
                </div>

                <div className={`review-content${advisorError ? " has-error" : ""}`} aria-live="polite">
                  <div className="review-content-title">
                    <span className="review-content-sparkle"><Sparkles size={14} /></span>
                    <div>
                      <strong>{advisorError ? "Review couldn’t be generated" : advisorText ? "What the advisor sees" : "Your traffic outlook"}</strong>
                      <span>{advisorText ? "Review based on the current design" : "Run a review for a plain-language explanation and next steps."}</span>
                    </div>
                    {advisorText && <span className="review-complete"><Check size={12} /> REVIEW READY</span>}
                  </div>

                  {advisorLoading ? (
                    <div className="review-loading">
                      <span className="review-loading-spinner" />
                      <div><strong>Reviewing your architecture</strong><span>Checking traffic, estimated headroom, connections, and the limiting tier.</span></div>
                    </div>
                  ) : advisorError ? (
                    <div className="review-error" role="alert">
                      <p>{advisorError}</p>
                      <button onClick={askAdvisor}>Try again <ArrowRight size={13} /></button>
                    </div>
                  ) : advisorItems.length > 0 ? (
                    <>
                      {advisorNotice && <p className="review-notice" role="status">{advisorNotice}</p>}
                      <div className="review-points">
                        {advisorItems.map((item, index) => (
                          <article className="review-point" key={`${index}-${item}`}>
                            <span className={`review-point-number${index === 1 ? " bottleneck-number" : ""}`}>
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <div>
                              <span>{["RPS explained", "Limiting tier", "Scale timing", "Recommendation 1", "Recommendation 2"][index] ?? "Insight"}</span>
                              <p>{item}</p>
                            </div>
                          </article>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="review-empty-state">
                      <div className="review-empty-icon"><Activity size={19} /></div>
                      <div>
                        <strong>Your system is modeled for about {formatNumber(results.supportedConcurrentUsers)} concurrent users</strong>
                        <p>
                          At the current request rate, the design sees {formatNumber(results.incomingRps)} RPS against an estimated {formatNumber(results.systemCapacityRps)} RPS ceiling. Ask the advisor to explain the result and suggest what to improve next.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="review-disclaimer">
                  <CircleHelp size={13} />
                  <span>Capacity is an assumption-based estimate, not a benchmark. Validate with representative load tests.</span>
                  <span className="review-updated-hint">Run the review again after changing your design.</span>
                </div>
              </section>
            )}
          </div>

          <footer className="page-footer">
            <span><span className="footer-status-dot" /> All changes saved locally</span>
            <span>ARCHWISE WORKBENCH <span className="footer-separator">/</span> CAPACITY MODEL 0.1</span>
          </footer>
        </div>
      </section>

      {toast && <div className="toast-message" role="status"><Check size={15} />{toast}<button onClick={() => setToast("")} aria-label="Dismiss"><X size={14} /></button></div>}
    </main>
  );
}

