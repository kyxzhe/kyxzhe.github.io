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
    title: 'We\'re going to ICLR 2027! 🎉',
    category: 'RESEARCH',
    date: '2026-12-18',
    summary:
      'Excited to share that our paper Reading Too Much into Context: Passive Exposure Can Steer LLM Decisions has been accepted at ICLR 2027! Huge thanks to my co-authors Lin Tian and Marian-Andrei Rizoiu for making this happen. See you in San Francisco!',
    topics: ['LLMs', 'Decision-Making', 'AI Safety', 'ICLR 2027'],
    cover: '/artwork/passive-exposure.webp',
    link: 'https://openreview.net/forum?id=LVlH4QhFVe',
    linkLabel: 'View on OpenReview',
  },
  {
    id: 'preprint-passive-exposure',
    title: 'Preprint: Reading Too Much into Context',
    category: 'RESEARCH',
    date: '2026-09-27',
    summary:
      'Our new arXiv preprint with Lin Tian and Marian-Andrei Rizoiu examines how passive exposure to external content can steer LLM decisions, including compliance with user requirements and judgements of false claims.',
    topics: ['LLMs', 'Decision-Making', 'AI Safety', 'Preprint'],
    cover: '/artwork/passive-exposure.webp',
    link: 'https://arxiv.org/abs/2609.33065',
    linkLabel: 'Read preprint',
  },
  {
    id: "phd-start",
    title: "Started PhD at UTS Behavioural Data Science Lab",
    category: "MILESTONE",
    date: "2025-09-01",
    summary:
      "Joined Marian-Andrei Rizoiu’s Behavioural Data Science Lab at UTS to study information diffusion and robust machine learning on social platforms.",
    topics: ["Robust ML", "Information Diffusion"],
    cover: '/artwork/phd-start.webp',
    link: "https://www.behavioral-ds.science/authors/kevin-zheng/",
    linkLabel: "Lab profile",
  },
  {
    id: "medal",
    title: "University Medal · University of Sydney",
    category: "AWARD",
    date: "2025-08-20",
    summary:
      "Received the University Medal from the University of Sydney for my honours thesis on learning with noisy labels.",
    topics: ["Awards", "Noisy Labels"],
    cover: '/artwork/university-medal.webp',
  },
  {
    id: "aws-cert",
    title: "AWS Certified Machine Learning – Specialty",
    category: "AWARD",
    date: "2025-01-05",
    summary:
      "Passed the AWS Certified Machine Learning – Specialty exam, validating production-ready ML practice for large-scale systems.",
    topics: ["MLOps", "Certification"],
    cover: '/artwork/certification.webp',
    link: "https://www.credly.com/badges/b324db7a-0cb4-41b9-b3a7-a3275dde8f6b/public_url",
    linkLabel: "Show credential",
  },
  {
    id: "teaching-guest-lecture",
    title: "Guest lecture for COMP5328: Advanced Machine Learning",
    category: "TEACHING",
    date: "2024-10-25",
    summary:
      "Delivered a guest lecture on large language models and the GPT architecture for a postgraduate machine learning course at the University of Sydney.",
    topics: ["Teaching", "LLMs"],
    cover: '/artwork/guest-lecture.webp',
    link: "https://docs.google.com/presentation/d/1dVlNKH4T4I7cRENnod2oLhxw31iyObg0/edit?usp=sharing&ouid=108745846433296526416&rtpof=true&sd=true",
    linkLabel: "View slides",
  },
  {
    id: "preprint-noisy-labels",
    title: "Preprint: “Can We Treat Noisy Labels as Accurate?”",
    category: "RESEARCH",
    date: "2024-05-21",
    summary:
      "Posted the EchoAlign preprint “Can We Treat Noisy Labels as Accurate?” on arXiv, proposing to treat noisy labels as accurate by editing inputs instead of relabeling them.",
    topics: ["Noisy Labels", "Preprint", "Robust ML"],
    cover: '/artwork/echoalign.webp',
    link: "https://arxiv.org/abs/2405.12969",
    linkLabel: "Read preprint",
  },
  {
    id: "graduation",
    title: "Graduated First Class Honours & Dalyell Scholar",
    category: "MILESTONE",
    date: "2024-10-03",
    summary:
      "Completed a combined Bachelor of Advanced Computing (Honours, Computational Data Science) and Bachelor of Science (Mathematics) at the University of Sydney and received the University Medal.",
    topics: ["Education", "Honours"],
    cover: '/artwork/graduation.webp',
  },
  {
    id: "teaching-started-comp5328",
    title: "Started as Casual Academic at the University of Sydney",
    category: "TEACHING",
    date: "2024-06-20",
    summary:
      "Started work as a Casual Academic in the School of Computer Science at the University of Sydney, teaching and supporting assessment for undergraduate and postgraduate computing units.",
    topics: ["Teaching", "Career"],
    cover: '/artwork/teaching-start.webp',
  },
  {
    id: "joined-trustworthy-ml-lab",
    title: "Joined Trustworthy Machine Learning Lab",
    category: "RESEARCH",
    date: "2022-05-12",
    summary:
      "Joined the Trustworthy Machine Learning Lab at the University of Sydney as a research assistant, working on noisy-label and semi-supervised learning.",
    topics: ["Research", "Noisy Labels", "Robust ML"],
    cover: '/artwork/research-lab.webp',
  },
];
