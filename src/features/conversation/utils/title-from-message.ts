const TITLE_FROM_MESSAGE_MAX_LENGTH = 48; // characters

// A conversation's first message becomes its title, cut to fit the sidebar.
export function toTitleFromMessage(content: string) {
  const singleLineContent = content.replace(/\s+/g, " ").trim();
  return singleLineContent.length > TITLE_FROM_MESSAGE_MAX_LENGTH
    ? `${singleLineContent.slice(0, TITLE_FROM_MESSAGE_MAX_LENGTH)}…`
    : singleLineContent;
}
