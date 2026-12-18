export type NewsCategory = "RESEARCH" | "AWARD" | "MILESTONE" | "TALK" | "TEACHING";

export type NewsItem = {
  id: string;
  title: string;
  summary: string;
  date: string; // ISO date
  category: NewsCategory;
  topics: string[];
  cover: string;
  link?: string;
  linkLabel?: string;
};

const categoryLabelMap: Record<NewsCategory, string> = {
  RESEARCH: "Research",
  AWARD: "Award",
  MILESTONE: "Milestone",
  TALK: "Talk",
  TEACHING: "Teaching",
};

export function formatNewsCategoryLabel(category: NewsCategory | "All" | string) {
  return category === "All" ? "All" : categoryLabelMap[category as NewsCategory] ?? category;
}

export const newsItems: NewsItem[] = [
  {
    id: 'iclr-2027-passive-exposure',
    title: 'Our paper was accepted at ICLR 2027',
    category: 'RESEARCH',
    date: '2026-12-18',
    summary:
      'Happy to share that our paper “Reading Too Much into Context” has been accepted at ICLR 2027. Many thanks to my co-authors Lin Tian and Marian-Andrei Rizoiu. See you in San Francisco!',
    topics: ['LLMs', 'Decision-Making', 'AI Safety', 'ICLR 2027'],
    cover: '/artwork/passive-exposure.webp',
    link: 'https://arxiv.org/abs/2609.33065',
    linkLabel: 'Read paper',
  },
  {
    id: 'preprint-passive-exposure',
    title: 'New preprint on LLM decision-making',
    category: 'RESEARCH',
    date: '2026-09-27',
    summary:
      'Can reading a few opinions change an LLM’s decision, even when they offer no reason to reconsider? Lin Tian, Marian-Andrei Rizoiu and I explore this question in our new preprint, “Reading Too Much into Context”.',
    topics: ['LLMs', 'Decision-Making', 'AI Safety', 'Preprint'],
    cover: '/artwork/passive-exposure.webp',
    link: 'https://arxiv.org/abs/2609.33065',
    linkLabel: 'Read preprint',
  },
  {
    id: "phd-start",
    title: 'Started my PhD at UTS',
    category: "MILESTONE",
    date: "2025-09-01",
    summary:
      'I’ve started my PhD at the University of Technology Sydney, working with Marian-Andrei Rizoiu in the Behavioural Data Science Lab. I’ll be studying how information spreads online.',
    topics: ["Robust ML", "Information Diffusion"],
    cover: '/artwork/phd-start.webp',
    link: "https://www.behavioral-ds.science/authors/kevin-zheng/",
    linkLabel: "Lab profile",
  },
  {
    id: "medal",
    title: 'Received the University Medal',
    category: "AWARD",
    date: "2025-08-20",
    summary:
      'I’m honoured to have received the University Medal in Advanced Computing from the University of Sydney. My Honours research focused on learning from noisy labels.',
    topics: ["Awards", "Noisy Labels"],
    cover: '/artwork/university-medal.webp',
  },
  {
    id: "aws-cert",
    title: 'Earned my AWS Machine Learning certification',
    category: "AWARD",
    date: "2025-01-05",
    summary:
      'I passed the AWS Certified Machine Learning – Specialty exam, which covers building, training and deploying machine learning models on AWS.',
    topics: ["MLOps", "Certification"],
    cover: '/artwork/certification.webp',
    link: "https://www.credly.com/badges/b324db7a-0cb4-41b9-b3a7-a3275dde8f6b/public_url",
    linkLabel: "Show credential",
  },
  {
    id: "teaching-guest-lecture",
    title: 'Guest lecture on large language models',
    category: "TEACHING",
    date: "2024-10-25",
    summary:
      'I gave a guest lecture for COMP5328 at the University of Sydney. We explored how GPT works and what happens as these models get larger.',
    topics: ["Teaching", "LLMs"],
    cover: '/artwork/guest-lecture.webp',
    link: "https://docs.google.com/presentation/d/1dVlNKH4T4I7cRENnod2oLhxw31iyObg0/edit?usp=sharing&ouid=108745846433296526416&rtpof=true&sd=true",
    linkLabel: "View slides",
  },
  {
    id: "preprint-noisy-labels",
    title: 'New preprint on learning with noisy labels',
    category: "RESEARCH",
    date: "2024-05-21",
    summary:
      'We’ve shared “Can We Treat Noisy Labels as Accurate?” on arXiv. In EchoAlign, we ask what happens if we edit an image to match its label instead of changing the label.',
    topics: ["Noisy Labels", "Preprint", "Robust ML"],
    cover: '/artwork/echoalign.webp',
    link: 'https://doi.org/10.1007/s11704-026-51604-z',
    linkLabel: 'Read journal article',
  },
  {
    id: "graduation",
    title: 'Finished my Honours research',
    category: "MILESTONE",
    date: "2024-10-03",
    summary:
      'I’ve wrapped up my Honours research in Computational Data Science at the University of Sydney. My thesis explored how to train models when some of the labels in the training data are wrong.',
    topics: ["Education", "Honours"],
    cover: '/artwork/graduation.webp',
  },
  {
    id: "teaching-started-comp5328",
    title: 'Started teaching at the University of Sydney',
    category: "TEACHING",
    date: "2024-06-20",
    summary:
      'I’ve joined the School of Computer Science as a casual academic. I’ll be teaching and marking assignments for undergraduate and postgraduate computing courses.',
    topics: ["Teaching", "Career"],
    cover: '/artwork/teaching-start.webp',
  },
  {
    id: "joined-trustworthy-ml-lab",
    title: 'Joined the Trustworthy Machine Learning Lab',
    category: "RESEARCH",
    date: "2022-05-12",
    summary:
      'I’ve joined the Trustworthy Machine Learning Lab at the University of Sydney as a research assistant. I’ll be working on noisy labels and semi-supervised learning.',
    topics: ["Research", "Noisy Labels", "Robust ML"],
    cover: '/artwork/research-lab.webp',
  },
];
