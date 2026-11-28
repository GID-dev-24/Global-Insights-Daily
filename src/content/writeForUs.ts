import type { WriteForUsPageContent } from '@/types/editorial';

export const writeForUsContent: WriteForUsPageContent = {
  seoTitle: 'Write for Us — Contributor Guidelines & Pitch Submission',
  seoDescription:
    'Submit guest articles, reported analysis, and specialist commentary to Global Insight Daily across 17 editorial sections.',
  hero: {
    eyebrow: 'Contribute to Global Insight Daily',
    title: 'Write for Us',
    subtitle:
      'We welcome journalists, researchers, industry practitioners, and thoughtful essayists to share original reporting and clear analysis with our global readership.',
    ctaLabel: 'Submit Your Article',
    image: {
      id: 'img-write-for-us-hero',
      url: '/images/articles/business-2.jpg',
      fallbackUrl: '/images/fallback-editorial.svg',
      alt: 'Editors and writers collaborating around an editorial conference table',
      width: 1200,
      height: 800,
    },
  },
  intro: {
    heading: 'Independent Voices Across Every Beat',
    paragraphs: [
      'Global Insight Daily publishes grounded, accessible journalism designed for curious readers who want context beyond breaking headlines. Whether you are unpacking semiconductor packaging economics, reviewing preventive health clinics, profiling an overlooked civic architect, or analyzing municipal infrastructure, our desk values clarity and primary-source rigor.',
      'We accept both formal article pitches and complete draft manuscripts. Every accepted piece receives careful line editing, clear typographic presentation, and permanent placement inside our categorized editorial archive.',
    ],
  },
  topicsSection: {
    heading: 'Accepted Topics & Editorial Sections',
    description:
      'Contributors may pitch stories aligned with any of our 17 active magazine sections below. Practical explainers, field reporting, and evidence-backed commentary perform best.',
  },
  guidelinesSection: {
    heading: 'Submission & Editorial Guidelines',
    recommendedWordCount: '800–2,000 words',
    items: [
      {
        id: 'guide-length',
        title: 'Recommended Article Length (800–2,000 Words)',
        description:
          'Standard reported features and practical guides should target 800 to 1,400 words, while deep-dive profiles and technical analyses may run up to 2,000 words. Avoid padded introductions and focus on substantive insight in every paragraph.',
      },
      {
        id: 'guide-originality',
        title: 'Strict Originality & Verification',
        description:
          'All submissions must be 100% original, unpublished elsewhere (including personal blogs or syndication feeds), and written by the credited author. Cite primary documents, public filings, peer-reviewed research, or direct interviews rather than repeating unverified secondary claims.',
      },
      {
        id: 'guide-formatting',
        title: 'Scannable Structure & Formatting',
        description:
          'Organize your draft with clear section subheadings (H2/H3), concise three-to-four-sentence paragraphs, and bulleted checklists where appropriate so readers can navigate complex subjects effortlessly.',
      },
      {
        id: 'guide-linking',
        title: 'Editorial Linking Standards',
        description:
          'Include relevant inline links only to authoritative primary sources, official documentation, or recognized research institutions. Promotional anchor text, affiliate links, and commercial link-building placements are automatically declined.',
      },
      {
        id: 'guide-attribution',
        title: 'Image Rights & Attribution Requirements',
        description:
          'If you supply supporting images or charts, include explicit copyright ownership or open-license documentation (such as Creative Commons or Public Domain source URLs) alongside accurate photographer credits and descriptive alt text.',
      },
    ],
  },
  benefitsSection: {
    heading: 'Benefits of Contributing',
    items: [
      {
        id: 'benefit-byline',
        title: 'Author Profile & Portfolio Credit',
        description:
          'Published contributors receive a dedicated author page displaying their editorial role, biography, beat expertise, and a link to their personal website or portfolio.',
      },
      {
        id: 'benefit-editing',
        title: 'Collaborative Editorial Review',
        description:
          'Work directly with our section editors on structure, headline clarity, fact-checking, and pacing so your reporting reads at its sharpest.',
      },
      {
        id: 'benefit-discovery',
        title: 'Cross-Section Readership',
        description:
          'Approved articles are featured across category archives, topic tags, related-story recommendations, and site search for durable reader discovery.',
      },
      {
        id: 'benefit-standards',
        title: 'Clean, Distraction-Free Presentation',
        description:
          'Stories appear in an uncluttered editorial layout with structured table-of-contents navigation, pull quotes, and clear metadata.',
      },
    ],
  },
  processSection: {
    heading: 'How Our Editorial Review Process Works',
    steps: [
      {
        stepNumber: 1,
        title: 'Submit Your Pitch or Draft',
        description:
          'Complete the contributor form below with your proposed headline, target section, concise summary, and optional DOCX or PDF manuscript.',
      },
      {
        stepNumber: 2,
        title: 'Desk Screening & Beat Alignment',
        description:
          'Our managing editors evaluate topic originality, reader usefulness, and fit within the chosen category within five business days.',
      },
      {
        stepNumber: 3,
        title: 'Copy Editing & Fact Verification',
        description:
          'Selected drafts undergo structural feedback, source link verification, image license checks, and final headline refinement.',
      },
      {
        stepNumber: 4,
        title: 'Publication & Author Attribution',
        description:
          'Once approved, your piece is scheduled for publication with your full byline, reading-time metadata, and contributor biography.',
      },
    ],
  },
  formSection: {
    heading: 'Submit Your Article Pitch',
    description:
      'Ready to contribute to Global Insight Daily? Share your article details, brief author biography, and optional draft file below.',
    demoNotice:
      'Demo Submission Mode: This form validates every field locally in your browser and displays a confirmation summary without sending emails, storing files, or persisting data to a server.',
    attachmentNote: 'Optional: Upload a draft manuscript in PDF or DOCX format (max 10 MB).',
    agreementLabel:
      'I confirm this submission is original work and agree to the Global Insight Daily editorial, originality, linking, and image attribution guidelines.',
  },
};
