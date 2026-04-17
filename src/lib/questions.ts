import { glob } from "astro/loaders";
import matter from "gray-matter";

export interface Appearance {
  year: number;
  month: string;
  examType: string;
  courseCode: string;
  marks: number;
  variantNote?: string;
}

export interface Question {
  id: string;
  chapter: number;
  topic: string;
  subtopic?: string;
  tags?: string[];
  appearances: Appearance[];
  hasAnswer: boolean;
  content: string;
  answer?: string;
  subject: string; // derived from folder
  chapterName?: string; // if i add lter
}

// map folder nmes to display info
export const subjectInfo: Record<string, { code: string; name: string; semester: number }> = {
  english: { code: 'SH651', name: 'Communication English', semester: 6 },
  oose: { code: 'CT659', name: 'Object Oriented Software Engineering', semester: 6 },
  pm: { code: 'CT658', name: 'Project Management', semester: 6 },
  cs: { code: 'CT656', name: 'Communication System', semester: 6 },
  es: { code: 'CT655', name: 'Embedded Systems', semester: 6 },
  pa: { code: 'EX653', name: 'Propagation and Antenna', semester: 6 },

  ee: { code: 'EXxxx', name: 'Subject', semester: 7 },
};

export async function getAllQuestions(): Promise<Question[]> {
  const questionFiles = import.meta.glob('/src/content/**/*.md', {
    as: 'raw',
    eager: true
  });

  const questions: Question[] = [];

  for (const [path, rawContent] of Object.entries(questionFiles)) {
    // extract subject and chapter from path
    const pathParts = path.split('/');
    const subject = pathParts[pathParts.length - 3];
    const chapterFolder = pathParts[pathParts.length - 2];
    const chapter = parseInt(chapterFolder.replace('ch', '')) || 1;

    const { data, content } = matter(rawContent as string);

    // split question and answer
    const parts = content.split('## Answer');
    const questionContent = parts[0]?.replace('**Question:**', '').trim() || '';
    const answerContent = parts[1]?.trim();

    questions.push({
      ...(data as Omit<Question, 'content' | 'answer' | 'subject' | 'chapter'>),
      chapter,
      subject,
      content: questionContent,
      answer: answerContent
    });
  }

  return questions;
}

export async function getQuestionsBySubject(subject: string): Promise<Question[]> {
  const all = await getAllQuestions();
  return all.filter(q => q.subject.toLowerCase() === subject.toLowerCase());
}

export function groupByChapter(questions: Question[]): Record<number, Question[]> {
  return questions.reduce((acc, q) => {
    if (!acc[q.chapter]) acc[q.chapter] = [];
    acc[q.chapter].push(q);
    return acc;
  }, {} as Record<number, Question[]>)
}