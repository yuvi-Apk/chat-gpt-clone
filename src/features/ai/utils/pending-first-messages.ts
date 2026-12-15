"use client";

// The home page creates the conversation, then the chat page sends the first message, so its
// answer streams where it will be read. This hands the text across that navigation.
const conversationIdToPendingText = new Map<string, string>();

export function setPendingFirstMessage(conversationId: string, text: string) {
  conversationIdToPendingText.set(conversationId, text);
}

// Removes it too, so a re-run effect can't send it twice.
export function takePendingFirstMessage(conversationId: string) {
  const text = conversationIdToPendingText.get(conversationId);
  conversationIdToPendingText.delete(conversationId);
  return text;
}
