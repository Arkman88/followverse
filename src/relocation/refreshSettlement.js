import { updateSettlementName } from '../geography/updateSettlementName.js'
import { socialMemory } from '../valley/socialMemory.js'

export const refreshSettlement = region => {
  const { social, socialDirty } = region

  updateSettlementName(region)
  region.membershipVersion = (region.membershipVersion ?? 0) + 1
  socialMemory(region, social)
  region.socialDirty = socialDirty
}
