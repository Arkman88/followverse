import {
  AmbientLight, PerspectiveCamera, PointLight, Scene
} from 'three'

import { carveStone } from './carveStone.js'
import { caveDebris } from './caveDebris.js'
import { EXIT_DISTANCE } from './exitArch.js'
import { caveExit } from './caveExit.js'
import { caveTorches } from './caveTorches.js'
import { sandFloor } from './sandFloor.js'
import { rockGrain } from './rockGrain.js'
import { engravedStone } from './engravedStone.js'
import { EYE_HEIGHT, EXIT_ANGLE, stoneLayout } from './stoneLayout.js'

export const caveRoom = people => {
  const scene = new Scene()
  const camera = new PerspectiveCamera(65, 1, .05, 15)
  const grain = rockGrain()
  const { image: { data, width, height } } = grain
  const tile = document.createElement('canvas')
  const floor = sandFloor(grain)
  const debris = caveDebris(grain)
  const passage = caveExit(grain)
  const { exit } = passage
  const torches = caveTorches(exit)
  const firelight = new PointLight(0xffab60, 39)
  const stones = []
  const dispose = () => {
    for (const stone of stones) {
      stone.geometry.dispose()
      stone.material.map.dispose()
      stone.material.dispose()
    }
    grain.dispose()
    debris.material.dispose()
    debris.geometry.dispose()
    floor.material.dispose()
    floor.geometry.dispose()
    torches.dispose()
    passage.dispose()
  }
  const illuminate = time => {
    torches.update(time)
    firelight.intensity = 39 + 1.6 * Math.sin(time * 2.1) + .8 * Math.cos(time * 4.6)
  }

  tile.width = width
  tile.height = height
  tile.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer), width, height), 0, 0)
  camera.rotation.order = 'YXZ'
  camera.position.y = EYE_HEIGHT
  firelight.position.set(.43, 1.3, -.65)
  exit.rotation.y = EXIT_ANGLE
  exit.translateZ(-EXIT_DISTANCE)
  scene.add(floor, debris, exit, firelight, new AmbientLight(0xffc48c, .69))
  for (const layout of stoneLayout(people.length)) {
    const mesh = engravedStone(layout, carveStone(layout, people, tile))

    stones.push(mesh)
    scene.add(mesh)
  }
  return { scene, camera, illuminate, exit, dispose }
}
