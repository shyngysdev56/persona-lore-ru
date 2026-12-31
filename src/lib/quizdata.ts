import raw from '~/content/p5x/quiz.json';
import { quiz } from './schema';
/** Вопросы теста, проверенные схемой: у каждого ответа есть очки известным героям. */
export const QUIZ = quiz.parse(raw);
