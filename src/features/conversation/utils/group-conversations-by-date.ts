import { differenceInCalendarDays } from "date-fns";

import type { ConversationDto } from "../actions/conversation-actions";

export type ConversationGroup = {
  label: string;
  conversations: ConversationDto[];
};

// Sidebar sections. The list arrives pinned first, then newest first, so order is kept.
export function groupConversationsByDate(
  conversations: ConversationDto[],
  now = new Date(),
): ConversationGroup[] {
  const groups: ConversationGroup[] = [
    { label: "Pinned", conversations: [] },
    { label: "Today", conversations: [] },
    { label: "Yesterday", conversations: [] },
    { label: "Previous 7 days", conversations: [] },
    { label: "Previous 30 days", conversations: [] },
    { label: "Older", conversations: [] },
  ];
  const [pinned, today, yesterday, lastWeek, lastMonth, older] = groups;

  for (const conversation of conversations) {
    if (conversation.isPinned) {
      pinned.conversations.push(conversation);
      continue;
    }
    const daysAgo = differenceInCalendarDays(now, conversation.lastMessageAt);
    if (daysAgo <= 0) today.conversations.push(conversation);
    else if (daysAgo === 1) yesterday.conversations.push(conversation);
    else if (daysAgo <= 7) lastWeek.conversations.push(conversation);
    else if (daysAgo <= 30) lastMonth.conversations.push(conversation);
    else older.conversations.push(conversation);
  }

  return groups.filter((group) => group.conversations.length > 0);
}
