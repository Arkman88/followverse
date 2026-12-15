export const learnCrafts = (regions, teachers = {}) => {
  const byKey = new Map(regions.map(region => [region.key, region]))

  for (const [key, teacher] of Object.entries(teachers)) {
    const village = byKey.get(key)
    const mentor = byKey.get(teacher)

    if (village && mentor) {
      const { activity, mood } = mentor.growth.chore

      village.learnedCraft = { x: 2, z: -3, activity: activity + ' по обычаю союзников', mood }
    }
  }
}
