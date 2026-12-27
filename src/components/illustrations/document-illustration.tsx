import type { ComponentType, SVGProps } from "react";
import type { IllustrationName } from "@/lib/document-illustration";
import {
  CalculusScene,
  DatabaseScene,
  NetworkScene,
  TreeScene,
} from "./course-scenes";
import {
  AiScene,
  ElectronicsScene,
  LanguageScene,
  MechanicsScene,
  OperatingSystemScene,
  PhilosophyScene,
  PhysicsScene,
  StatisticsScene,
} from "./subject-scenes";
import { ExamScene, LabScene, NoteScene, SlideScene } from "./type-scenes";

const scenes: Record<
  IllustrationName,
  ComponentType<SVGProps<SVGSVGElement>>
> = {
  ai: AiScene,
  statistics: StatisticsScene,
  philosophy: PhilosophyScene,
  language: LanguageScene,
  physics: PhysicsScene,
  "operating-system": OperatingSystemScene,
  mechanics: MechanicsScene,
  electronics: ElectronicsScene,
  database: DatabaseScene,
  network: NetworkScene,
  calculus: CalculusScene,
  tree: TreeScene,
  exam: ExamScene,
  slide: SlideScene,
  lab: LabScene,
  note: NoteScene,
};

export function DocumentIllustration({
  name,
  className,
}: {
  name: IllustrationName;
  className?: string;
}) {
  const Scene = scenes[name];
  return <Scene className={className} preserveAspectRatio="xMidYMid slice" />;
}
