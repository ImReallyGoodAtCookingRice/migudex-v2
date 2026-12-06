import type { Group, PerspectiveCamera, Scene, Vector2, WebGLRenderer } from 'three'

export interface World {
  scene: Scene
  camera: PerspectiveCamera
  renderer: WebGLRenderer
  model: Group
  host: HTMLElement
  pointer: Vector2
  signal: AbortSignal
  low: boolean
  invalidate(): void
}
