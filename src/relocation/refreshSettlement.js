import { updateSettlementName } from '../geography/updateSettlementName.js'
import { huts } from '../valley/layout.js'
import { socialMemory } from '../valley/socialMemory.js'

export const refreshSettlement = region => {
  const { residents, water, social, socialDirty } = region

  updateSettlementName(region)
  if (water) {
    for (const [index, person] of residents.entries()) {
      person.home = huts[Math.floor(index / 4) % huts.length]
    }
  }
  region.membershipVersion = (region.membershipVersion ?? 0) + 1
  socialMemory(region, social)
  region.socialDirty = socialDirty
}
