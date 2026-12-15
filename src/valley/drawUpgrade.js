const rock = 0x8c8174
const bone = 0xf3daab
const wood = 0x75452b

export const drawUpgrade = ({ boards, goods, posts, roofs, material, accent }, { x, z, model }) => {
  if (model === 'baskets') {
    goods.put(x, .14, z + .58, .86, .159, .31, rock)
    for (let i = -3; i <= 3; i++) {
      posts.put(x + i * .086, .321, z + .61, .028, .31, .028, bone, 0, 0, Math.PI / 2)
    }
    posts.put(x, .33, z + .47, .052, .64, .052, bone, 0, Math.PI / 2)
    for (const side of [-1, 1]) {
      goods.put(x + side * .52, .29, z + .56, .08, .065, .19, bone, side * .38)
    }
  } else if (model === 'fish') {
    posts.put(x, .042, z, 1.09, .084, 1.09, 0xba7745)
    for (let i = 0; i < 14; i++) {
      const angle = i * Math.PI / 7

      boards.put(x + .92 * Math.sin(angle), .087, z + .92 * Math.cos(angle),
        .123, .019, .224, i % 2 ? bone : accent, angle)
    }
  } else if (model === 'cache') {
    for (const side of [-1, 1]) {
      goods.put(x + side * .58, .63, z - .27, .27, .44, .28, rock, 0, side * .12)
    }
    posts.put(x, 1.04, z - .27, .91, .18, .4, 0xb4a18a)
    for (let i = -2; i <= 2; i++) {
      goods.put(x + i * .204, 1.21, z - .26, .104, .109, .115, i % 2 ? material : 0xb45439)
    }
  } else if (model === 'beads') {
    for (let i = -1; i <= 1; i++) {
      const px = x + i * .58
      const height = i === 0 ? .68 : .48

      posts.put(px, height / 2, z + .49, .255, height, .255, wood, 0, Math.PI)
      posts.put(px, height, z + .49, .278, .074, .278, bone)
      posts.put(px, height - .069, z + .49, .259, .06, .259, accent)
      for (const side of [-1, 1]) {
        boards.put(px + side * .061, height / 2, z + .724, .021, height, .018, bone, 0, side * .25)
      }
    }
  } else if (model === 'lodge') {
    for (const side of [-1, 1]) {
      const px = x + side * .62

      posts.put(px, .209, z + .72, .227, .416, .227, wood)
      posts.put(px, .414, z + .72, .249, .048, .249, accent)
      for (let j = 0; j < 8; j++) {
        goods.put(px + .151 * Math.sin(j * .785), .463, z + .72 + .151 * Math.cos(j * .785),
          .064, .068, .064, j % 2 ? material : bone)
      }
    }
  } else if (model === 'totem') {
    for (let i = -1; i <= 1; i++) {
      const px = x + i * .77
      const pz = z - .84 + Math.abs(i) * .43
      const height = i === 0 ? 2.85 : 1.95

      posts.put(px, height / 2, pz, .129, height, .129, wood, 0, -i * .06)
      posts.put(px + i * .06, 1.11, pz, .141, .091, .141, accent)
      for (let leaf = 0; leaf < 8; leaf++) {
        const yaw = leaf * Math.PI / 4

        goods.put(px + i * .112 + .27 * Math.sin(yaw), height, pz + .27 * Math.cos(yaw),
          .132, .062, .398, leaf % 2 ? 0x758f39 : 0x516c32, yaw, 0, leaf % 2 ? .35 : -.38)
      }
    }
  } else if (model === 'hearth') {
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6
      const height = i % 3 === 0 ? .73 : .33
      const px = x + .97 * Math.sin(angle)
      const pz = z + .97 * Math.cos(angle)

      posts.put(px, height / 2, pz, .127, height, .146, rock, angle)
      posts.put(px, height, pz, .114, .051, .124, i % 3 === 0 ? 0xefaa4d : bone, angle)
    }
  } else if (model === 'art') {
    for (const side of [-1, 1]) {
      posts.put(x + side * .89, .951, z, .1, 1.9, .1, wood)
      posts.put(x + side * .89, 1.43, z, .109, .174, .109, accent)
      goods.put(x + side * .89, 1.67, z, .14, .156, .143, bone)
    }
    roofs.put(x, 2.21, z, 1.23, .94, .89, 0xdfc28c)
  } else if (model === 'barter') {
    for (const side of [-1, 1]) {
      posts.put(x + side * .86, .82, z - .43, .075, 1.64, .075, wood)
      for (let i = 0; i < 4; i++) {
        goods.put(x + side * .98, .16 + i * .117, z, .15, .092, .45, i % 2 ? material : bone)
      }
    }
    posts.put(x, 1.48, z - .43, .063, 2.06, .063, wood, 0, Math.PI / 2)
    for (let i = -3; i <= 3; i++) {
      posts.put(x + i * .2, 1.27, z - .43, .014, .39, .014, bone)
      goods.put(x + i * .2, 1.08, z - .43, .076, .124, .045, i % 2 ? accent : bone)
    }
  } else if (model === 'council') {
    for (let i = 0; i < 6; i++) {
      const angle = (i + .5) * Math.PI / 3
      const height = 1.13 - .7 * Math.cos(angle)
      const px = x + 1.02 * Math.sin(angle)
      const pz = z + 1.02 * Math.cos(angle)

      posts.put(px, height / 2, pz, .206, height, .154, rock, angle, .064)
      posts.put(px, height * .72, pz, .197, .088, .151, accent, angle)
    }
    goods.put(x, 1.79, z - .88, .814, .185, .233, 0xa69983)
  }
}
