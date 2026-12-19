import { MathUtils } from 'three'

export const selfieCamera = (camera, { position, up, labelHeight }, aspect) => {
  const portrait = camera.clone()
  const point = position.clone().addScaledVector(up, labelHeight * .55).project(camera)
  const visible = Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 && Math.abs(point.z) <= 1
  const width = Math.min(camera.aspect, aspect)
  const height = width / aspect
  const centerX = visible ? (1 + point.x) / 2 : .5
  const centerY = visible ? (1 - point.y) / 2 : .5
  const x = MathUtils.clamp(centerX * camera.aspect - width / 2, 0, camera.aspect - width)
  const y = MathUtils.clamp(centerY - height / 2, 0, 1 - height)

  // Crop the existing view without moving the camera or stretching the scene.
  portrait.setViewOffset(camera.aspect, 1, x, y, width, height)
  return portrait
}
