export const pickVisitor = (ray, { root, guests, scene }) => {
  const [athlete] = scene.group.visible ? ray.intersectObjects(scene.targets) : []
  const [guest] = guests.group.visible ? ray.intersectObject(guests.group) : []
  const hit = guest && (athlete === undefined || guest.distance < athlete.distance) ? guest : athlete

  if (hit && root.visible) {
    const resident = hit === guest ? guests.owner(hit) : scene.owner(hit)

    for (const child of root.children) {
      if (child.visible && child !== guests.group && child !== scene.group) {
        const [obstacle] = ray.intersectObject(child)

        if (obstacle && obstacle.distance < hit.distance) {
          return null
        }
      }
    }
    return { resident, distance: hit.distance, olympic: true }
  }
  return null
}
