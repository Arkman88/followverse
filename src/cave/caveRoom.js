import {
  AmbientLight, CanvasTexture, CircleGeometry, DodecahedronGeometry, InstancedMesh,
  Mesh, MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry, PointLight,
  RepeatWrapping, Scene, SRGBColorSpace, TextureLoader
} from 'three'

import stone from './stone.svg'
import mural from './mural.svg'
import figure from './figure.svg'
import { charcoalWriter } from './charcoalWriter.js'
import { caveTorches } from './caveTorches.js'
import { caveExit } from './caveExit.js'
import { CEILING, WALL_COUNT, wallLayout } from './wallLayout.js'

const radius = 4
const height = 4
const arc = Math.PI * 2 / WALL_COUNT
const width = 2 * radius * Math.tan(arc / 2)
const pixels = 768

export const caveRoom = people => {
  const scene = new Scene()
  const camera = new PerspectiveCamera(65, 1, .05, 15)
  const light = new PointLight(0xffcf9d, 54)
  const texture = new TextureLoader().load(stone, () => refresh())
  const rock = new MeshStandardMaterial({ map: texture, flatShading: true })
  const disk = new CircleGeometry(radius + 1, 32)
  const floor = new Mesh(disk, rock)
  const exit = caveExit()
  const torches = caveTorches(exit)
  const blocks = new InstancedMesh(new DodecahedronGeometry(1), rock, WALL_COUNT * 12)
  const block = new Object3D()
  const panel = new PlaneGeometry(width + .01, height, 24, 32)
  const { attributes: { position } } = panel
  const walls = []
  const write = charcoalWriter()
  const animal = new Image()
  const human = new Image()
  const dispose = () => {
    animal.onload = null
    human.onload = null
    texture.dispose()
    rock.dispose()
    torches.dispose()
    exit.material.map.dispose()
    exit.material.dispose()
    exit.geometry.dispose()
    disk.dispose()
    blocks.dispose()
    blocks.geometry.dispose()
    panel.dispose()
    for (const { map, material } of walls) {
      map.dispose()
      material.dispose()
    }
    walls.length = 0
  }
  const refresh = () => {
    const { image } = texture

    for (const { context, map, overhead } of walls) {
      const { canvas: { width, height } } = context

      context.fillStyle = '#785745'
      context.fillRect(0, 0, width, height)
      if (image) {
        context.drawImage(image, 0, 0, width, height)
      }
      if (overhead === false && animal.naturalWidth) {
        context.drawImage(animal, 65, 95, width - 130, 150)
      }
      map.needsUpdate = true
    }
    if (walls.length === WALL_COUNT) {
      people.forEach(({ name }, index) => {
        const { wall, x, y, width, height, angle } = wallLayout(people.length, index)
        const { context } = walls[wall]
        const { canvas } = context
        const availableWidth = width * canvas.width
        const availableHeight = height * canvas.height
        const span = Math.min(availableWidth, availableHeight * 2)
        const size = Math.min(112, availableHeight * .49, span * .4)
        const sine = Math.abs(Math.sin(angle))
        const cosine = Math.cos(angle)
        const scale = Math.min(1,
          availableWidth / (span * cosine + size * 2 * sine),
          availableHeight / (span * sine + size * 2 * cosine)
        )

        context.save()
        context.translate(x * canvas.width, y * canvas.height)
        context.rotate(angle)
        context.scale(scale, scale)
        if (human.naturalWidth) {
          context.drawImage(human, -size / 2, -size * .72, size, size)
        }
        write(context, name, size, span)
        context.restore()
      })
    }
  }

  camera.rotation.order = 'YXZ'
  camera.position.y = 1.65
  light.position.set(0, 1.55, 0)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(3, 3)
  floor.rotation.x = -Math.PI / 2
  scene.add(floor, exit, blocks, light, new AmbientLight(0xffddbc, 1.35))
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const fade = Math.max(0, 1 - (2 * x / width) ** 2)

    position.setZ(i, fade * (.07 * Math.sin(4 * x + y) + .025 * Math.cos(12 * y - x)))
  }
  panel.computeVertexNormals()
  for (let i = 0; i < WALL_COUNT; i++) {
    const angle = i * arc
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    const map = new CanvasTexture(canvas)
    const overhead = i === CEILING
    const material = new MeshStandardMaterial({ map, flatShading: true })
    const wall = new Mesh(panel, overhead ? rock : material)

    canvas.width = overhead ? pixels * 2 : pixels
    canvas.height = overhead ? canvas.width : Math.round(pixels * height / width)
    map.colorSpace = SRGBColorSpace
    wall.rotation.y = angle
    wall.position.set(-radius * Math.sin(angle), height / 2, -radius * Math.cos(angle))
    walls.push({ context, map, material, overhead })
    scene.add(wall)
    if (overhead) {
      const ceiling = new Mesh(disk, material)

      ceiling.rotation.x = Math.PI / 2
      ceiling.position.y = height
      scene.add(ceiling)
      exit.rotation.y = angle
      exit.position.copy(wall.position)
      exit.position.y = .35
      exit.translateZ(.13)
    }
    for (let j = 0; j < 12; j++) {
      const id = i * 12 + j
      const theta = angle + arc * (j % 6) / 6
      const top = j >= 6
      const distance = radius - .15 + .27 * Math.sin(id * 7)
      const scale = .32 + .16 * Math.sin(id * 13)

      block.position.set(-distance * Math.sin(theta), top ? height : 0, -distance * Math.cos(theta))
      block.rotation.set(id, theta, id * .2)
      block.scale.set(.56, top ? scale * 1.6 : scale, .48)
      block.updateMatrix()
      blocks.setMatrixAt(id, block.matrix)
    }
  }
  animal.onload = refresh
  human.onload = refresh
  animal.src = mural
  human.src = figure
  return { scene, camera, torches, exit, refresh, dispose }
}
