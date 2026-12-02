/** 前端生成 id（真实后端入库后可替换为服务端 id，mock 阶段足够用） */
let seq = 0
export function genId(prefix = 'id'): string {
  seq += 1
  return `${prefix}_${Date.now().toString(36)}_${seq.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`
}

/** 深拷贝（结构化数据，无函数/符号） */
export function deepClone<T>(value: T): T {
  return structuredClone(value)
}

export function nowIso(): string {
  return new Date().toISOString()
}
