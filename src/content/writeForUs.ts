export interface WriteForUsEditorialContent {
  seoTitle: string;
  seoDescription: string;
  title: string;
  introParagraphs: string[];
  invitationHeading: string;
  invitationParagraphs: string[];
  acceptedTopicsHeading: string;
  acceptedTopicsIntro: string;
  guidelinesHeading: string;
  guidelines: string[];
  linksHeading: string;
  linksRequirements: string[];
  benefitsHeading: string;
  benefits: string[];
  notAcceptedHeading: string;
  notAccepted: string[];
  howToSubmitHeading: string;
  howToSubmitSteps: string[];
  ctaHeading: string;
  ctaDescription: string;
  ctaUnavailableNotice: string;
}

export const writeForUsContent: WriteForUsEditorialContent = {
  seoTitle: 'Write for Us – Submit a Guest Post',
  seoDescription:
    'Read the Global Insight Daily guest posting guidelines, accepted categories and topics, editorial linking standards, and how to submit an article pitch.',
  title: 'Write for Us – Submit a Guest Post',
  introParagraphs: [
    'Global Insight Daily is an independent digital publication covering technology, business, digital marketing, health, fashion, lifestyle, travel, education, real estate, food, and everyday practical insight.',
    'Our editorial desk welcomes clear, accurate, reader-first journalism and practical guides that help professionals, founders, and everyday readers make better-informed decisions.',
  ],
  invitationHeading: 'Who We Invite to Contribute',
  invitationParagraphs: [
    'We invite subject-matter specialists, practitioners, researchers, industry analysts, educators, and experienced writers to contribute original guest articles to Global Insight Daily.',
    'Whether you are sharing a step-by-step tutorial, a well-researched industry analysis, or actionable guidance for small businesses and everyday readers, we prioritize substance, clarity, and factual accuracy over promotional copy.',
  ],
  acceptedTopicsHeading: 'Accepted Categories and Topics',
  acceptedTopicsIntro:
    'We accept guest post pitches and complete drafts aligned with any of our 11 parent categories and their subcategories listed below:',
  guidelinesHeading: 'Guest Posting Guidelines',
  guidelines: [
    'All submitted articles must be 100% original, unique, relevant, and well-written. Previously published, plagiarized, or duplicate content will not be accepted.',
    'Articles should be between 1,000 and 1,400 words.',
    'We prefer informative listicles, step-by-step tutorials, practical guides, industry insights, and actionable advice for small businesses.',
    'Articles must be easy to read, well-structured, and divided into relevant sections with descriptive subheadings.',
    'Proper SEO-related keywords should be included naturally throughout the content without keyword stuffing.',
    'Submitted images must be original, properly licensed, or authorized for publication. Image credits must be provided where applicable.',
    'All factual claims must be accurate and supported by trustworthy sources when necessary.',
    'All submissions must meet our editorial and quality standards before publication.',
    'Global Insight Daily reserves the right to edit, reject, or request revisions to submitted articles.',
  ],
  linksHeading: 'Links and Editorial Requirements',
  linksRequirements: [
    'All links included in the article must point to relevant, high-quality, and trustworthy websites.',
    'Ideally, include no more than one link per 300 words, with a maximum of three editorial links in total, including any author link.',
    'The preferred link structure is two relevant external links to trustworthy websites and one internal link pointing to a relevant Global Insight Daily article or page.',
    'All links must be naturally placed within the article and relevant to the subject. Additional citations required for factual accuracy may be considered during editorial review.',
    'Editorially justified links may remain standard followed links. Paid, sponsored, promotional, or otherwise compensated links must be appropriately disclosed and qualified using sponsored or nofollow attributes.',
    'We appreciate authors voluntarily referencing their published guest posts in future relevant articles. Reciprocal linking is not mandatory.',
  ],
  benefitsHeading: 'Benefits of Contributing',
  benefits: [
    'Share practical expertise and original insights with readers across 11 core editorial sections.',
    'Receive editorial line-editing feedback focused on clarity, structure, and source accuracy.',
    'Appear with clear author attribution and a dedicated contributor profile within your assigned category.',
    'Note: Submitting a draft does not guarantee publication, permanent backlinks, domain authority increases, or search engine rankings.',
  ],
  notAcceptedHeading: 'Content That Will Not Be Accepted',
  notAccepted: [
    'Plagiarized, spun, duplicate, or previously published articles (including personal blog syndications).',
    'Thin, automatically generated content lacking original insight, practical usefulness, or human editorial value.',
    'Promotional press releases, affiliate-stuffed reviews, or articles written primarily for link placement.',
    'Keyword-stuffed drafts, misleading headlines, or unsupported health, financial, or legal claims.',
    'Content involving restricted, unlawful, or policy-violating subject matter, or submissions accompanied by unlicensed images.',
  ],
  howToSubmitHeading: 'How to Submit an Article',
  howToSubmitSteps: [
    'Select one parent category and matching subcategory from our accepted topics list above.',
    'Prepare a clear pitch or complete 1,000–1,400 word draft formatted with descriptive H2/H3 subheadings and source citations.',
    'Verify that all external links (up to three total editorial links unless factual citations require review) are relevant, trustworthy, and properly disclosed if sponsored.',
    'Include a short author bio relevant to your chosen category and provide source/licensing credits for any images.',
    'Send your pitch or inquiry using the editorial contact option below.',
  ],
  ctaHeading: 'Contact the Editorial Team',
  ctaDescription:
    'Ready to propose a guest post or ask a question about our editorial standards? Reach out to the Global Insight Daily desk.',
  ctaUnavailableNotice:
    'Direct editorial email intake is not yet configured in this demonstration edition. Please use our Contact Us page to review contact availability.',
};
