// Names for the Website Text screen, in the order the sections appear on the site
export const TEXT_GROUPS: { key: string; label: string; hint: string }[] = [
  { key: 'meta', label: 'Search Engine Title', hint: 'What Google shows for the site.' },
  { key: 'nav', label: 'Menu', hint: 'The meeting button, the language button and the Home label. Menu links are under Menu & Footer.' },
  { key: 'hero', label: 'Hero', hint: 'The first screen of the homepage.' },
  { key: 'trust', label: 'Client Logos', hint: 'The label above the logos.' },
  { key: 'problems', label: 'Problems', hint: 'The dark card: heading, text, button and the picture description. The picture is under Contact & Links.' },
  { key: 'services', label: 'Services Section', hint: 'Heading and buttons on the homepage.' },
  { key: 'outcomes', label: 'Expert Insights', hint: 'Heading, four points and photo descriptions.' },
  { key: 'projects', label: 'Portfolio Section', hint: 'Heading and link on the homepage.' },
  { key: 'outcomeCards', label: 'Outcome Cards Section', hint: 'The hidden heading of the stacking cards.' },
  { key: 'testimonials', label: 'Customer Reviews', hint: 'Heading, star ratings and client count.' },
  { key: 'delivery', label: 'Delivery Stories', hint: 'Heading, text and button.' },
  { key: 'process', label: 'Process', hint: 'Heading and the three steps.' },
  { key: 'pricing', label: 'Pricing Section', hint: 'Heading, default button and the note below the cards.' },
  { key: 'technologies', label: 'Technologies Section', hint: 'Heading. The cards are under Technologies.' },
  { key: 'faq', label: 'FAQ Section', hint: 'Heading and the call card.' },
  { key: 'inquiry', label: 'Inquiry Form', hint: 'Closing section and every label in the form.' },
  { key: 'footer', label: 'Footer', hint: 'About text, headings and the bottom line. Links, social links and offices are under Menu & Footer.' },
  { key: 'servicePage', label: 'Services Page', hint: 'The page listing all services.' },
  { key: 'serviceDetail', label: 'Service Details', hint: 'Labels on each service page.' },
  { key: 'projectPage', label: 'Projects Page', hint: 'The page listing all projects.' },
  { key: 'projectDetail', label: 'Project Details', hint: 'Labels on each project page.' },
  { key: 'caseStudiesPage', label: 'Case Studies Page', hint: 'The page listing all case studies.' },
  { key: 'caseStudyDetail', label: 'Case Study Details', hint: 'Labels on each case study.' },
  { key: 'reviewsPage', label: 'Reviews Page', hint: 'Title, headings and labels on the Reviews page. The reviews themselves are under Customer Reviews.' },
  { key: 'productsPage', label: 'Products Page', hint: 'Headings, filters and labels.' },
  { key: 'teamPage', label: 'Team Page', hint: 'The top of the team page.' },
  { key: 'team', label: 'Team Page Section', hint: 'The heading above the team cards.' },
  { key: 'contactPage', label: 'Contact Page', hint: 'Everything on the contact page, with its address.' },
  { key: 'pricingPage', label: 'Pricing Page', hint: 'Headings and text on the Pricing page. Its lists are under Pricing Page in the Website menu.' },
  { key: 'blog', label: 'Insights', hint: 'The Insights pages and the Insights section on the homepage. The menu link’s name is under Menu & Footer.' },
  { key: 'chat', label: 'Chat Assistant', hint: 'Buttons and messages in the chat window. Its greeting and suggestions are under AI Settings.' },
  { key: 'customPage', label: 'Custom Pages', hint: 'Labels on the pages written under Website → Pages, such as the date line.' },
  { key: 'error', label: 'Error Pages', hint: 'Shown when a page is missing or fails.' },
];

// Every text shown as words on the site understands a few HTML tags (components/ui/RichText.tsx), and Website Text shows a
// preview when one is used. These are the exceptions, used where formatting cannot show: titles and descriptions for
// search engines, screen reader labels and the grey hint inside empty form boxes. Tags typed there are removed.
export const PLAIN_TEXT = /^(meta\..+|a11y\..+|.+\.metaTitle|.+[pP]laceholder|nav\.switchLanguageLabel)$/;

// Fields that always open as a large box, as they usually hold line breaks
export const RICH_TEXT = /^hero\.subtitleLines\.\d+$/;

const words = (key: string) => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (letter) => letter.toUpperCase());

// Text that is edited on another screen, so it is left out here: menu links and offices under Menu & Footer, budget
// choices under Contact & Links
export const TEXT_EDITED_ELSEWHERE = /^(nav\.(services|portfolio|products|pricing|caseStudies|reviews|contact|team)|footer\.(serviceLinks\..*|bangladesh|bangladeshAddress|italy|italyAddress)|contactPage\.form\.budgets\..*)$/;

// hero.titleLines.0 becomes "Title Lines 1"
export const textLabel = (path: string) => {
  const parts: string[] = [];
  for (const piece of path.split('.').slice(1)) {
    if (/^\d+$/.test(piece) && parts.length > 0) parts[parts.length - 1] += ` ${Number(piece) + 1}`;
    else parts.push(words(piece));
  }
  return parts.join(' · ');
};
