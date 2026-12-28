/** The pages of the organization, in the order that they are listed. */
export const sections = [
  { title: 'General', icon: 'settings', href: '/organization/general' },
  { title: 'Properties', icon: 'apartment', href: '/organization/properties' },
  { title: 'Members', icon: 'group', href: '/organization/members' },
] as const

export type SectionIconProps = { name: (typeof sections)[number]['icon']; size?: number }
