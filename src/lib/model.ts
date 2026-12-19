import { Edge, MarkerType, Node } from "@xyflow/react";

export type ComponentKind =
  | "users"
  | "cdn"
  | "load-balancer"
  | "api"
  | "cache"
  | "database"
  | "queue"
  | "object-storage";

export type ComponentData = {
  label: string;
  kind: ComponentKind;
  subtitle: string;
  instances: number;
  vcpu: number;
  memoryGb: number;
  readReplicas: number;
};

export type ArchitectureNode = Node<ComponentData, "component">;

export type EntityData = {
  name: string;
  fields: string[];
  note: string;
};

export type EntityNode = Node<EntityData, "entity">;

export type TrafficProfile = {
  peakConcurrentUsers: number;
  requestsPerUserMinute: number;
  readRatio: number;
  cacheHitRatio: number;
};

export type SimulationResult = {
  incomingRps: number;
  apiCapacityRps: number;
  databaseReadCapacityQps: number;
  databaseWriteCapacityQps: number;
  databaseCapacityRps: number;
  systemCapacityRps: number;
  supportedConcurrentUsers: number;
  utilization: number;
  bottleneck: string;
  status: "healthy" | "watch" | "overloaded";
};

export const initialArchitectureNodes: ArchitectureNode[] = [
  {
    id: "browser",
    type: "component",
    position: { x: 70, y: 205 },
    data: {
      label: "Web clients",
      kind: "users",
      subtitle: "Browser & mobile",
      instances: 1,
      vcpu: 1,
      memoryGb: 1,
      readReplicas: 0,
    },
  },
  {
    id: "cdn",
    type: "component",
    position: { x: 315, y: 205 },
    data: {
      label: "Edge CDN",
      kind: "cdn",
      subtitle: "Static assets",
      instances: 1,
      vcpu: 2,
      memoryGb: 4,
      readReplicas: 0,
    },
  },
  {
    id: "load-balancer",
    type: "component",
    position: { x: 560, y: 205 },
    data: {
      label: "Load balancer",
      kind: "load-balancer",
      subtitle: "TLS · health checks",
      instances: 2,
      vcpu: 2,
      memoryGb: 4,
      readReplicas: 0,
    },
  },
  {
    id: "api",
    type: "component",
    position: { x: 805, y: 205 },
    data: {
      label: "API cluster",
      kind: "api",
      subtitle: "Node.js · stateless",
      instances: 3,
      vcpu: 4,
      memoryGb: 8,
      readReplicas: 0,
    },
  },
  {
    id: "cache",
    type: "component",
    position: { x: 805, y: 415 },
    data: {
      label: "Redis cache",
      kind: "cache",
      subtitle: "Session & hot data",
      instances: 1,
      vcpu: 2,
      memoryGb: 8,
      readReplicas: 0,
    },
  },
  {
    id: "database",
    type: "component",
    position: { x: 1080, y: 205 },
    data: {
      label: "PostgreSQL",
      kind: "database",
      subtitle: "Primary · 1 read replica",
      instances: 1,
      vcpu: 4,
      memoryGb: 16,
      readReplicas: 1,
    },
  },
  {
    id: "queue",
    type: "component",
    position: { x: 1080, y: 415 },
    data: {
      label: "Job queue",
      kind: "queue",
      subtitle: "Async workloads",
      instances: 1,
      vcpu: 2,
      memoryGb: 4,
      readReplicas: 0,
    },
  },
];

export const initialArchitectureEdges: Edge[] = [
  { id: "e-browser-cdn", source: "browser", target: "cdn", sourceHandle: "out", targetHandle: "in", animated: true },
  { id: "e-cdn-lb", source: "cdn", target: "load-balancer", sourceHandle: "out", targetHandle: "in" },
  { id: "e-lb-api", source: "load-balancer", target: "api", sourceHandle: "out", targetHandle: "in", animated: true },
  {
    id: "e-api-cache",
    source: "api",
    target: "cache",
    sourceHandle: "bottom",
    targetHandle: "top",
    label: "cache lookup",
  },
  { id: "e-api-db", source: "api", target: "database", sourceHandle: "out", targetHandle: "in", animated: true },
  {
    id: "e-api-queue",
    source: "api",
    target: "queue",
    sourceHandle: "bottom",
    targetHandle: "top",
    label: "async writes",
  },
];

export const initialEntityNodes: EntityNode[] = [
  {
    id: "users-entity",
    type: "entity",
    position: { x: 90, y: 110 },
    data: {
      name: "users",
      fields: ["id  ·  uuid  ·  PK", "email  ·  varchar  ·  unique", "created_at  ·  timestamp"],
      note: "Identity & account profile",
    },
  },
  {
    id: "orders-entity",
    type: "entity",
    position: { x: 440, y: 110 },
    data: {
      name: "orders",
      fields: ["id  ·  uuid  ·  PK", "user_id  ·  uuid  ·  FK", "status  ·  enum", "total  ·  decimal"],
      note: "Order lifecycle",
    },
  },
  {
    id: "items-entity",
    type: "entity",
    position: { x: 790, y: 110 },
    data: {
      name: "order_items",
      fields: ["id  ·  uuid  ·  PK", "order_id  ·  uuid  ·  FK", "product_id  ·  uuid  ·  FK", "quantity  ·  integer"],
      note: "Products in an order",
    },
  },
  {
    id: "products-entity",
    type: "entity",
    position: { x: 790, y: 400 },
    data: {
      name: "products",
      fields: ["id  ·  uuid  ·  PK", "name  ·  varchar", "price  ·  decimal", "inventory  ·  integer"],
      note: "Catalog & stock",
    },
  },
];

export const initialEntityEdges: Edge[] = [
  {
    id: "rel-users-orders",
    source: "users-entity",
    target: "orders-entity",
    sourceHandle: "out",
    targetHandle: "in",
    label: "1 : many",
    type: "smoothstep",
    markerEnd: { type: MarkerType.ArrowClosed },
  },
  {
    id: "rel-orders-items",
    source: "orders-entity",
    target: "items-entity",
    sourceHandle: "out",
    targetHandle: "in",
    label: "1 : many",
    type: "smoothstep",
    markerEnd: { type: MarkerType.ArrowClosed },
  },
  {
    id: "rel-products-items",
    source: "products-entity",
    target: "items-entity",
    sourceHandle: "out",
    targetHandle: "in",
    label: "1 : many",
    type: "smoothstep",
    markerEnd: { type: MarkerType.ArrowClosed },
  },
];

export const defaultTrafficProfile: TrafficProfile = {
  peakConcurrentUsers: 1200,
  requestsPerUserMinute: 12,
  readRatio: 80,
  cacheHitRatio: 70,
};

const API_RPS_PER_VCPU = 80;
const DATABASE_READ_QPS_PER_VCPU = 220;
const DATABASE_WRITE_QPS_PER_VCPU = 90;

export function simulateCapacity(
  nodes: ArchitectureNode[],
  traffic: TrafficProfile,
): SimulationResult {
  const incomingRps =
    (Math.max(0, traffic.peakConcurrentUsers) *
      Math.max(0, traffic.requestsPerUserMinute)) /
    60;

  const apiNodes = nodes.filter((node) => node.data.kind === "api");
  const apiCapacityRps = apiNodes.reduce(
    (total, node) =>
      total + node.data.instances * node.data.vcpu * API_RPS_PER_VCPU,
    0,
  );

  const databaseNodes = nodes.filter((node) => node.data.kind === "database");
  const hasCache = nodes.some((node) => node.data.kind === "cache");
  const cacheHitRatio = hasCache ? traffic.cacheHitRatio / 100 : 0;
  const readRatio = traffic.readRatio / 100;
  const writesPerRequest = 1 - readRatio;
  const readsPerRequest = readRatio * (1 - cacheHitRatio);
  const databaseReadCapacityQps = databaseNodes.reduce(
    (total, node) =>
      total +
      node.data.instances *
        node.data.vcpu *
        DATABASE_READ_QPS_PER_VCPU *
        (1 + Math.max(0, node.data.readReplicas)),
    0,
  );
  const databaseWriteCapacityQps = databaseNodes.reduce(
    (total, node) =>
      total + node.data.vcpu * DATABASE_WRITE_QPS_PER_VCPU * node.data.instances,
    0,
  );

  const readLimitedRps =
    readsPerRequest > 0
      ? databaseReadCapacityQps / readsPerRequest
      : Number.POSITIVE_INFINITY;
  const writeLimitedRps =
    writesPerRequest > 0
      ? databaseWriteCapacityQps / writesPerRequest
      : Number.POSITIVE_INFINITY;
  const databaseCapacityRps = Math.min(readLimitedRps, writeLimitedRps);
  const systemCapacityRps =
    apiNodes.length === 0
      ? 0
      : Math.min(
          apiCapacityRps,
          databaseNodes.length > 0 ? databaseCapacityRps : Number.POSITIVE_INFINITY,
        );
  const utilization =
    systemCapacityRps > 0 ? incomingRps / systemCapacityRps : Number.POSITIVE_INFINITY;
  const supportedConcurrentUsers =
    traffic.requestsPerUserMinute > 0
      ? Math.floor((systemCapacityRps * 60) / traffic.requestsPerUserMinute)
      : 0;

  let bottleneck = "API cluster";
  if (apiNodes.length === 0) {
    bottleneck = "No API server";
  } else if (databaseNodes.length > 0 && databaseCapacityRps < apiCapacityRps) {
    bottleneck =
      readLimitedRps <= writeLimitedRps ? "Database reads" : "Database writes";
  } else if (apiCapacityRps === 0) {
    bottleneck = "API cluster";
  } else if (databaseNodes.length === 0) {
    bottleneck = "API cluster (database not modeled)";
  }

  return {
    incomingRps,
    apiCapacityRps,
    databaseReadCapacityQps,
    databaseWriteCapacityQps,
    databaseCapacityRps,
    systemCapacityRps,
    supportedConcurrentUsers,
    utilization,
    bottleneck,
    status:
      utilization > 1
        ? "overloaded"
        : utilization >= 0.75
          ? "watch"
          : "healthy",
  };
}
