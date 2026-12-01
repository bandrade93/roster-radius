import { channelName } from '@roster-radius/core';

/** A channel as a label: "clever" is "Clever", "manual_upload:Family Messaging LLC" is "Manual upload". */
export function channelLabel(channel: string): string {
  if ((channel.split(':')[0] ?? channel) === 'other') return 'Other';

  const name = channelName(channel);
  return name.charAt(0).toUpperCase() + name.slice(1);
}
