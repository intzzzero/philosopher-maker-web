import type { PhilosopherDefinition, PhilosopherId } from '../engine/types';

/**
 * Real (deceased) thinkers referenced by guardian answers and ending portrait rows.
 * Life dates, core works and the exact passages each answer paraphrases are documented
 * in docs/content/philosophy-sources.md. Portraits exist only for ending-row philosophers.
 */
const P = (
  id: PhilosopherId,
  nameKo: string,
  nameEn: string,
  hasPortrait = false,
): PhilosopherDefinition => ({
  id,
  nameKo,
  nameEn,
  portraitPath: hasPortrait ? `/pixel/philosophers/${id}.png` : null,
});

export const PHILOSOPHERS: readonly PhilosopherDefinition[] = [
  P('socrates', '소크라테스', 'Socrates', true),
  P('heraclitus', '헤라클레이토스', 'Heraclitus'),
  P('aristotle', '아리스토텔레스', 'Aristotle', true),
  P('diogenes', '디오게네스', 'Diogenes of Sinope'),
  P('epicurus', '에피쿠로스', 'Epicurus', true),
  P('lucretius', '루크레티우스', 'Lucretius', true),
  P('pyrrho', '피론', 'Pyrrho of Elis', true),
  P('sextus_empiricus', '섹스투스 엠피리쿠스', 'Sextus Empiricus', true),
  P('cicero', '키케로', 'Cicero', true),
  P('seneca', '세네카', 'Seneca', true),
  P('epictetus', '에픽테토스', 'Epictetus', true),
  P('marcus_aurelius', '마르쿠스 아우렐리우스', 'Marcus Aurelius', true),
  P('buddha', '고타마 붓다', 'Gautama Buddha', true),
  P('confucius', '공자', 'Confucius', true),
  P('mencius', '맹자', 'Mencius', true),
  P('laozi', '노자', 'Laozi', true),
  P('zhuangzi', '장자', 'Zhuangzi', true),
  P('montaigne', '몽테뉴', 'Michel de Montaigne', true),
  P('descartes', '데카르트', 'René Descartes', true),
  P('spinoza', '스피노자', 'Baruch Spinoza', true),
  P('leibniz', '라이프니츠', 'G. W. Leibniz', true),
  P('locke', '로크', 'John Locke', true),
  P('hume', '흄', 'David Hume', true),
  P('rousseau', '루소', 'Jean-Jacques Rousseau', true),
  P('kant', '칸트', 'Immanuel Kant'),
  P('mill', '밀', 'John Stuart Mill'),
  P('kierkegaard', '키르케고르', 'Søren Kierkegaard', true),
  P('emerson', '에머슨', 'Ralph Waldo Emerson', true),
  P('thoreau', '소로', 'Henry David Thoreau', true),
  P('marx', '마르크스', 'Karl Marx', true),
  P('nietzsche', '니체', 'Friedrich Nietzsche'),
  P('william_james', '윌리엄 제임스', 'William James', true),
  P('dewey', '듀이', 'John Dewey', true),
  P('husserl', '후설', 'Edmund Husserl', true),
  P('mead', '조지 허버트 미드', 'George Herbert Mead'),
  P('polanyi', '마이클 폴라니', 'Michael Polanyi'),
  P('sartre', '사르트르', 'Jean-Paul Sartre', true),
  P('arendt', '한나 아렌트', 'Hannah Arendt', true),
  P('merleau_ponty', '메를로퐁티', 'Maurice Merleau-Ponty', true),
  P('simone_weil', '시몬 베유', 'Simone Weil'),
  P('camus', '카뮈', 'Albert Camus'),
  P('adorno', '아도르노', 'Theodor W. Adorno', true),
  P('popper', '포퍼', 'Karl Popper'),
  P('levinas', '레비나스', 'Emmanuel Levinas'),
  P('rawls', '롤스', 'John Rawls'),
  // Kindred spirits beyond academic philosophy (writers, artists, scientists, musicians)
  P('tasha_tudor', '타샤 튜더', 'Tasha Tudor', true),
  P('emily_dickinson', '에밀리 디킨슨', 'Emily Dickinson', true),
  P('marie_curie', '마리 퀴리', 'Marie Curie', true),
  P('vermeer', '요하네스 페르메이르', 'Johannes Vermeer', true),
  P('matsuo_basho', '마쓰오 바쇼', 'Matsuo Basho', true),
  P('richard_feynman', '리처드 파인만', 'Richard Feynman', true),
  P('js_bach', '요한 제바스티안 바흐', 'Johann Sebastian Bach', true),
  P('jane_jacobs', '제인 제이콥스', 'Jane Jacobs', true),
  P('leonardo_da_vinci', '레오나르도 다 빈치', 'Leonardo da Vinci', true),
  P('john_cage', '존 케이지', 'John Cage', true),
  P('saint_exupery', '생텍쥐페리', 'Antoine de Saint-Exupéry', true),
  P('baek_seok', '백석', 'Baek Seok', true),
  P('george_orwell', '조지 오웰', 'George Orwell', true),
  P('rachel_carson', '레이첼 카슨', 'Rachel Carson', true),
  P('yun_dong_ju', '윤동주', 'Yun Dong-ju', true),
  P('bill_evans', '빌 에반스', 'Bill Evans', true),
] as const;

export const PHILOSOPHERS_BY_ID: Readonly<Record<PhilosopherId, PhilosopherDefinition>> =
  Object.fromEntries(PHILOSOPHERS.map((p) => [p.id, p])) as Readonly<
    Record<PhilosopherId, PhilosopherDefinition>
  >;
