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
  chapter: string;
  topicName: string;
  subtopic?: string;
  tags?: string[];
  appearances: Appearance[];
  hasAnswer: boolean;
  content: string;
  answer?: string;
  subject: string; // derived from folder
  chapterName?: string; // if i add lter
}

export interface TopicGroup {
  topic: string;
  questions: Question[];
}

export interface ChapterGroup {
  chapter: number;
  topics: TopicGroup[];
}

// map folder names to display info
export const subjectInfo: Record<
  string,
  { code: string; name: string; semester: number }
> = {
  english: { code: "SH651", name: "Communication English", semester: 6 },
  oose: {
    code: "CT659",
    name: "Object Oriented Software Engineering",
    semester: 6,
  },
  pm: { code: "CT658", name: "Project Management", semester: 6 },
  comsys: { code: "CT656", name: "Communication System", semester: 6 },
  es: { code: "CT655", name: "Embedded Systems", semester: 6 },
  pa: { code: "EX653", name: "Propagation and Antenna", semester: 6 },

  rf: { code: "EX716", name: "RF aand Micrwave Engineering", semester: 7 },
  ai: { code: "CT710", name: "Artificail Intelligence", semester: 7 },
  om: { code: "ME708", name: "Organization and Management", semester: 7 },
  dsap: {
    code: "EX710",
    name: "Digital Signal Analysis and Processing",
    semester: 7,
  },
  wcom: { code: "EX715", name: "Elective I", semester: 7 },
  eli: { code: "EX725", name: "Elective I", semester: 7 },
};

export async function getAllQuestions(): Promise<Question[]> {
  const questionFiles = import.meta.glob("/src/content/**/*.md", {
    as: "raw",
    eager: true,
  });

  const questions: Question[] = [];

  for (const [path, rawContent] of Object.entries(questionFiles)) {
    // extract subject and chapter from path
    const pathParts = path.split("/");
    const subject = pathParts[pathParts.length - 4];
    const chapter = pathParts[pathParts.length - 3];
    const topicName = pathParts[pathParts.length - 2];
    const { data, content } = matter(rawContent as string);

    // split question and answer
    const parts = content.split("## Answer");
    const questionContent = parts[0]?.replace("**Question:**", "").trim() || "";
    const answerContent = parts[1]?.trim();

    questions.push({
      ...(data as Omit<
        Question,
        "content" | "answer" | "subject" | "chapter" | "topicName"
      >),
      chapter,
      subject,
      topicName,
      content: questionContent,
      answer: answerContent,
    });
  }

  return questions;
}

export async function getQuestionsBySubject(
  subject: string,
): Promise<Question[]> {
  const all = await getAllQuestions();
  return all.filter((q) => q.subject.toLowerCase() === subject.toLowerCase());
}

export function groupByChapterAndTopic(questions: Question[]): ChapterGroup[] {
  const chapterMap = new Map<number, Map<string, Question[]>>();

  for (const question of questions) {
    if (!chapterMap.has(question.chapter)) {
      chapterMap.set(question.chapter, new Map());
    }

    const topicMap = chapterMap.get(question.chapter)!;
    const topicKey = question.topicName || "Uncategorized";

    if (!topicMap.has(topicKey)) {
      topicMap.set(topicKey, []);
    }

    topicMap.get(topicKey)!.push(question);
  }

  const chapterGroups: ChapterGroup[] = [];

  for (const [chapterNum, topicMap] of chapterMap) {
    const topics: TopicGroup[] = [];

    for (const [topicName, topicQuestions] of topicMap) {
      const sortedQuestions = topicQuestions.sort((a, b) =>
        a.id.localeCompare(b.id),
      );

      topics.push({
        topic: topicName,
        questions: sortedQuestions,
      });
    }

    topics.sort((a, b) => a.topic.localeCompare(b.topic));

    chapterGroups.push({
      chapter: chapterNum,
      topics,
    });
  }

  chapterGroups.sort((a, b) => a.chapter - b.chapter);

  return chapterGroups;
}

export function groupByChapter(
  questions: Question[],
): Record<number, Question[]> {
  return questions.reduce(
    (acc, q) => {
      if (!acc[q.chapter]) acc[q.chapter] = [];
      acc[q.chapter].push(q);
      return acc;
    },
    {} as Record<number, Question[]>,
  );
}
