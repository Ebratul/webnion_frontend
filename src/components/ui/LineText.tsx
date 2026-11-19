import { RichWords } from './RichText';

// Splits text into words so LineReveal can group them by the line they land on. Formatting the admin added under Website
// Text (bold, colour, <br>…) wraps the words it covers.
export const LineText = ({ text }: { text: string }) => (
  <RichWords text={text} word={(word, key) => <span key={key} className="line-word">{word}</span>} />
);
