# 철학 고증 원전표 — Philosophy Sources

The game's questions and answers are built on real philosophy, not on PHILOSOZZY essays. This table is their only source of evidence.

- Every guardian answer (`src/data/choices.ts` and `src/data/conversations.ts`) restates a documented position in the guardian's own words.
- Every ending's philosopher row (`src/data/endings.ts` → `philosopherIds`) lists 2–3 real philosophers whose tradition the ending most resembles.
- Rule: if a claim can't be backed up in this table, it doesn't go into the game. When you change an answer, update this table at the same time. `src/data/__tests__/philosophy-data.test.ts` checks that every ID appears here.

Citation format: author, work, section (by the original's chapter/section scheme). Life dates use the commonly accepted dates.

---

## 1. 단계별 문답 (8 stages × 4 answers)

### Stage 01 · 8세 · 「안다는 것」 — epistemology
> 선생님이 그렇다고 하면 다 맞는 거예요? 뭔가를 진짜로 안다는 건 어떻게 알 수 있어요?

| Choice | Thinker | Source | Position restated |
|---|---|---|---|
| a | `descartes` René Descartes (1596–1650) | *Meditations on First Philosophy* I–II | Methodical doubt sets aside everything that can be doubted. The thinking self (cogito), which survives that doubt, becomes the first certainty. |
| b | `confucius` 공자 (551–479 BC) | 『논어』 위정 17 "知之爲知之 不知爲不知 是知也" | Knowing means saying "I know" about what you know and "I don't know" about what you don't. |
| c | `rousseau` J.-J. Rousseau (1712–1778) | *Émile* Book III | The child should know things because they worked them out, not because someone told them. Learning comes from direct experience of things, not from words. |
| d | `dewey` John Dewey (1859–1952) | *Democracy and Education* ch. 11 "Experience and Thinking" | Knowledge comes from experience in which we act, test, and see the results. Learning happens through shared activity. |

### Stage 02 · 10세 · 「좋은 삶」 — ethics (eudaimonia)
> 착하게 살면 꼭 행복해져요? 잘 산다는 건 대체 어떻게 사는 거예요?

| Choice | Thinker | Source | Position restated |
|---|---|---|---|
| a | `socrates` Socrates (c. 470–399 BC) | Plato, *Apology* 38a | An unexamined life is not worth living. |
| b | `diogenes` Diogenes of Sinope (c. 412–323 BC) | Diogenes Laërtius, *Lives* VI.37 | He saw a child drinking from cupped hands and threw away his own cup. The fewer your needs, the more self-sufficient (autarkeia) and free you are. |
| c | `zhuangzi` 장자 (c. 369–286 BC) | 『장자』 외편 변무 "鳧脛雖短 續之則憂 鶴脛雖長 斷之則悲" | The duck's leg is short and the crane's is long; lengthening or cutting either brings grief. The good is not one fixed standard; each thing has its own nature. |
| d | `aristotle` Aristotle (384–322 BC) | *Nicomachean Ethics* VIII.1, 1155a5 | Even with every other good, no one would choose to live without friends. Friendship is part of the good life. |

### Stage 03 · 12세 · 「변하는 나」 — personal identity
> 잎이 다 떨어져도 저 나무는 같은 나무예요? 저도 자꾸 변하는데, 그래도 계속 저예요?

| Choice | Thinker | Source | Position restated |
|---|---|---|---|
| a | `heraclitus` Heraclitus (c. 535–475 BC) | DK B12, B91; Plato, *Cratylus* 402a | You cannot step into the same river twice. Everything flows, and change is how the world is. |
| b | `buddha` Gautama Buddha (c. 5th c. BC) | Saṃyutta Nikāya 22.59 *Anattalakkhaṇa Sutta* (무아상경) | None of the five aggregates (오온) is a self to cling to as "this is me" (anattā, 무아). Seeing this ends attachment. |
| c | `hume` David Hume (1711–1776) | *A Treatise of Human Nature* 1.4.6 | When I look inward I never catch a "self", only particular perceptions. The self is "a bundle of perceptions". |
| d | `mead` George Herbert Mead (1863–1931) | *Mind, Self, and Society* (1934) Part III | The self is not given at birth. It forms in social interaction, by taking the attitudes of others (the I and the Me). |

### Stage 04 · 14세 · 「자유와 운명」 — free will & determinism
> 제가 고른 게 진짜 제가 고른 거예요? 사실 다 정해져 있는 거 아니에요?

| Choice | Thinker | Source | Position restated |
|---|---|---|---|
| a | `epictetus` Epictetus (c. 50–135) | *Enchiridion* 1 | Some things are up to us (judgment, desire, how we respond) and some are not (body, reputation, outcome). Our freedom lies in the first. |
| b | `sartre` Jean-Paul Sartre (1905–1980) | *L'existentialisme est un humanisme* (1946) | Existence precedes essence: there is no fixed human nature, and a person is what they make of themselves through choices. Refusing to choose is also a choice. |
| c | `spinoza` Baruch Spinoza (1632–1677) | *Ethics* V, Prop. 6; IV Preface | To the extent the mind understands things as necessary through their causes, it has more power over its passions. Freedom is understanding necessity. |
| d | `marx` Karl Marx (1818–1883) | *The Eighteenth Brumaire of Louis Bonaparte* ch. 1 | People make their own history, but not under conditions they chose; they make it under conditions given and handed down from the past. |

### Stage 05 · 16세 · 「누구의 말을 믿을까」 — authority & autonomy (tension stage)
> 어른들 말이 다 맞는 건 아니잖아요. 그럼 저는 누구 말을 믿어야 해요?

| Choice | Thinker | Source | Position restated |
|---|---|---|---|
| a | `kant` Immanuel Kant (1724–1804) | "Beantwortung der Frage: Was ist Aufklärung?" (1784) | Enlightenment is leaving self-incurred immaturity. *Sapere aude*: have the courage to use your own understanding without another's guidance. |
| b | `nietzsche` Friedrich Nietzsche (1844–1900) | *Also sprach Zarathustra* I, "Von der schenkenden Tugend" §3 | One repays a teacher badly by remaining only a pupil. Zarathustra tells his disciples to leave him and find themselves. |
| c | `mill` John Stuart Mill (1806–1873) | *On Liberty* ch. 2 | Even a true opinion becomes "dead dogma" if it never meets opposition. You must hear the other side to keep your own view alive. |
| d | `polanyi` Michael Polanyi (1891–1976) | *The Tacit Dimension* (1966) ch. 1 | "We can know more than we can tell." Tacit knowledge is passed on by working beside a practitioner, the way an apprentice learns. |

### Stage 06 · 18세 · 「고통과 실패」 — suffering (tension stage)
> 열심히 준비했는데 다 틀어졌어요. 이렇게 힘든 일은 대체 왜 겪어야 해요?

| Choice | Thinker | Source | Position restated |
|---|---|---|---|
| a | `seneca` Seneca (c. 4 BC–AD 65) | *Epistulae Morales* 13.4 | "We suffer more often in imagination than in reality." Don't carry tomorrow's fears ahead of time. |
| b | `camus` Albert Camus (1913–1960) | *Le Mythe de Sisyphe* (1942) | The world gives no answer to our demand for meaning (the absurd). Sisyphus pushes the rock up again anyway, and "one must imagine Sisyphus happy". |
| c | `popper` Karl Popper (1902–1994) | *Conjectures and Refutations* (1963) Introduction | Knowledge grows by proposing conjectures and removing errors. Finding mistakes and learning from them is the method. |
| d | `simone_weil` Simone Weil (1909–1943) | *Attente de Dieu*, "Réflexions sur le bon usage des études scolaires" | Loving your neighbour fully means being able to ask a sufferer "What are you going through?" Attention is the purest generosity. |

### Stage 07 · 20세 · 「함께 사는 법」 — social & political philosophy
> 세상에는 저랑 다른 사람이 너무 많아요. 생각이 다른 이들과 어떻게 함께 살아가야 할까요?

| Choice | Thinker | Source | Position restated |
|---|---|---|---|
| a | `arendt` Hannah Arendt (1906–1975) | *The Human Condition* (1958) ch. V | Through speech and action among plural others, a person reveals "who" they are. |
| b | `thoreau` Henry David Thoreau (1817–1862) | *Walden* (1854) ch. 2 "Where I Lived, and What I Lived For" | "Simplify, simplify." He went to the woods to front only the essential facts of life, free of others' conventions. |
| c | `rawls` John Rawls (1921–2002) | *A Theory of Justice* (1971) §24 | Choose society's rules behind a veil of ignorance, not knowing your own position. The result looks after the worst off (the difference principle). |
| d | `laozi` 노자 (전통적 연대 c. 6th c. BC) | 『도덕경』 8장 "上善若水 水善利萬物而不爭 處衆人之所惡" | The highest good is like water: it benefits all things without contending and settles in low places others avoid. |

### Stage 08 · 24세 · 「삶의 의미」 — meaning of life
> 제 길로 떠나기 전에 하나만 물을게요. 사람은 결국 무엇을 위해 사는 거예요?

| Choice | Thinker | Source | Position restated |
|---|---|---|---|
| a | `epicurus` Epicurus (341–270 BC) | *Letter to Menoeceus* 124–132 | "Death is nothing to us": while we exist death is not, and when death comes we are not. Happiness is calm (ataraxia), found in simple pleasures and friendship. |
| b | `kierkegaard` Søren Kierkegaard (1813–1855) | Gilleleje journal, 1 Aug 1835 | Find "a truth which is true for me", the idea "for which I am willing to live and die". |
| c | `montaigne` Michel de Montaigne (1533–1592) | *Essais* II.12 "Apologie de Raimond Sebond" | His motto "Que sais-je?" (What do I know?) — keep questioning instead of claiming certainty. |
| d | `levinas` Emmanuel Levinas (1906–1995) | *Totalité et Infini* (1961) Section III | The face of the other calls on me and makes me responsible. Ethics comes before any theory of being. |

---

## 2. 성장 사이의 문답 (4 scenes × 4 answers)

### 9세 · 공평하게 나누기

| Choice | Thinker | 원전 | 답변의 근거 |
|---|---|---|---|
| `conversation_09_a` | `aristotle` | [『니코마코스 윤리학』 V.3](https://classics.mit.edu/Aristotle/nicomachaen.5.v.html) | 분배의 비례를 함께한 일에 비례해 몫을 나누는 방식으로 적용한다. |
| `conversation_09_b` | `mill` | [『공리주의』 제5장](https://laits.utexas.edu/poltheory/mill/util/util.c05.html) | 누구에게나 행복과 그 수단에 대한 동등한 청구가 있다는 논지를 그림에 참여할 몫에 적용한다. |
| `conversation_09_c` | `mencius` | [『맹자』 공손추 상 6](https://afe.easia.columbia.edu/ps/china/mencius_human_nature.pdf) | 곤경에 처한 사람에게 먼저 가는 측은지심이 인의 싹이라는 대목을 분필이 없는 아이에게 적용한다. |
| `conversation_09_d` | `rawls` | [『정의론』 §24](https://laisve.lt/wp-content/uploads/2023/04/Rawls-A-Theory-of-Justice.pdf#page=141) | 자기 처지를 모르는 상태에서 규칙을 고르는 무지의 베일을 도착 순서에 빗댄다. |

### 13세 · 친구에게 해 줄 말

| Choice | Thinker | 원전 | 답변의 근거 |
|---|---|---|---|
| `conversation_13_a` | `cicero` | [『우정에 관하여』 §§89–91](https://sourcebooks.web.fordham.edu/ancient/cicero-friendship.asp) | 우정에서 조언은 숨김없이 하되 거칠게 하지 않는다. |
| `conversation_13_b` | `confucius` | [『논어』 안연 23](https://en.wikisource.org/wiki/The_Chinese_Classics/Volume_1/Confucian_Analects/XII) | 친구에게 성의껏 권하고, 받아들일 수 없어 하면 멈춘다. |
| `conversation_13_c` | `mill` | [『자유론』 제2장](https://www.gutenberg.org/files/34901/34901-h/34901-h.htm) | 한쪽 견해에 머물지 않고 실제로 다른 견해를 들어야 자기 판단의 근거를 알 수 있다. |
| `conversation_13_d` | `seneca` | [『루킬리우스에게 보내는 편지』 3.2–3](https://en.wikisource.org/wiki/Moral_letters_to_Lucilius/Letter_3) | 신뢰할 만하다고 판단한 벗에게는 걱정과 생각을 터놓는다. |

### 17세 · 어디까지 말해도 될까

| Choice | Thinker | 원전 | 답변의 근거 |
|---|---|---|---|
| `conversation_17_a` | `mill` | [『자유론』 제1장](https://www.gutenberg.org/files/34901/34901-h/34901-h.htm) | 타인에게 끼치는 해악이 자유의 한계가 된다는 원칙을 사진을 다시 보내는 행위에 적용한다. |
| `conversation_17_b` | `kant` | [『윤리형이상학 정초』 제2절, AA 4:429](https://www.gutenberg.org/files/5682/5682-h/5682-h.htm) | 타인을 단순한 수단으로 삼지 않는다는 인간성 정식을 사진 속 당사자의 의사를 확인하는 행동으로 옮긴다. |
| `conversation_17_c` | `confucius` | [『논어』 위령공 24](https://en.wikisource.org/wiki/The_Chinese_Classics/Volume_1/Confucian_Analects/XV) | 자신에게 원하지 않는 일을 남에게도 하지 않는 서(恕)의 관점에서 생각한다. |
| `conversation_17_d` | `epictetus` | [『엥케이리디온』 §33](https://epictetus-enchiridion.org/en/read/) | 필요한 말 위주로 하며 남을 평가하는 이야기를 삼가라는 지침을 대화방에 적용한다. |

### 22세 · 내 하루의 값

| Choice | Thinker | 원전 | 답변의 근거 |
|---|---|---|---|
| `conversation_22_a` | `seneca` | [『인생의 짧음에 관하여』 1.3–4](https://www.intratext.com/IXT/ENG1323/_P1.HTM) | 시간이 부족하다는 판단에 앞서 자기 시간을 어디에 쓰는지 살핀다. |
| `conversation_22_b` | `thoreau` | [『월든』 「경제」](https://www.gutenberg.org/files/205/205-h/205-h.htm) | 무엇을 얻는 데 드는 비용에는 그 대가로 내놓는 삶의 시간도 포함된다. |
| `conversation_22_c` | `aristotle` | [『정치학』 VIII.3](https://classics.mit.edu/Aristotle/politics.8.eight.html) | 여가는 일의 회복 수단에 그치지 않으며 그 자체로 즐기고 쓸 줄 알아야 한다. |
| `conversation_22_d` | `epicurus` | [「메노이케우스에게 보내는 편지」 §§127–131](https://classics.mit.edu/Epicurus/menoec.html) | 필요한 욕구와 그렇지 않은 욕구를 가리고, 넉넉하지 않을 때도 가진 것으로 즐길 수 있는지 살핀다. |

## 3. 엔딩 × 철학자 (16 endings, portrait row)

| Ending | Signature traits | `schoolSubtitle` | Philosophers (row order) | Why they fit |
|---|---|---|---|---|
| garden 정원 | temperance + experience | 에피쿠로스학파 | `epicurus`, `lucretius` (c. 99–55 BC, *De Rerum Natura*) | Epicurus's school was called "the Garden"; its ideal is calm and modest pleasures. |
| solitude 고독 | freedom + temperance | 실존주의 | `kierkegaard`, `sartre` | The single individual (*den Enkelte*); a self made through free choice. |
| reason 이성 | reason + skepticism | 대륙 합리론 | `descartes`, `spinoza`, `leibniz` (1646–1716, *Monadologie*) | Reaching clear knowledge by doubt and by deduction. |
| everyday 일상 | experience + solidarity | 미국 실용주의 | `william_james` (1842–1910, *Pragmatism*), `dewey` | Judging ideas by their consequences in everyday life; inquiry carried out together. |
| wanderer 길 위 | freedom + experience | 도가 | `zhuangzi` (逍遙遊), `laozi` | Wandering free (소요유) and following nature (무위자연). |
| question 질문 | skepticism + freedom | 소크라테스의 문답과 회의 | `socrates`, `montaigne` | Socratic questioning (elenchus) and admitting ignorance; Montaigne's "Que sais-je?" |
| architect 질서 | reason + temperance | 스토아학파 | `epictetus`, `seneca`, `marcus_aurelius` (121–180, *Meditations*) | Living in accordance with reason (logos); separating what is up to us from what is not. |
| agora 광장 | solidarity + reason | 사회계약론과 공화주의 | `rousseau` (*Du contrat social*), `arendt` | The general will and a public realm shared by citizens. |
| craft 손끝 | experience + reason | 현상학 | `husserl` (1859–1938, "zu den Sachen selbst"), `merleau_ponty` (1908–1961, *Phénoménologie de la perception*) | Back to the things themselves; the body as how we perceive the world. |
| silence 침묵 | temperance + skepticism | 피론주의 회의학파 | `pyrrho` (c. 360–270 BC), `sextus_empiricus` (c. 2nd c., *Outlines of Pyrrhonism*) | Suspending judgment (epoché) and refraining from assertion (aphasia) lead to calm (ataraxia). |
| bridge 우정 | solidarity + freedom | 고전 우정론 | `aristotle` (*NE* VIII–IX), `cicero` (106–43 BC, *De Amicitia*) | Friendship as freely shared virtue between equals. |
| hearth 식탁 | temperance + solidarity | 유가 | `confucius`, `mencius` (c. 372–289 BC, 『맹자』) | Benevolence (仁) and ritual (禮) practised in daily relationships; compassion (측은지심). |
| lantern 경계 | skepticism + solidarity | 비판적 사회철학 | `marx`, `adorno` (1903–1969, *Minima Moralia*) | Critique of society as it is ("ruthless criticism of all that exists") aimed at human liberation. |
| horizon 새벽 | freedom + reason | 미국 초월주의 | `emerson` (1803–1882, "Self-Reliance"), `thoreau` | Self-reliance and intuitive reason; a life that wakes up to every morning. |
| memory 기록 | experience + skepticism | 영국 경험론 | `locke` (1632–1704, *Essay* II.1, tabula rasa), `hume` | All knowledge comes from experience; doubt about causation and the self. |
| harmony 여백 | balanced | 중도와 중용의 사상 | `buddha` (중도, 초전법륜경 SN 56.11), `aristotle` (*NE* II.6, the mean) | The middle way between two extremes, and virtue as a mean. |

## 4. 표기 원칙
- Names follow common Korean usage in published translations (e.g., 메를로퐁티, 키르케고르).
- Choice labels paraphrase the position in everyday speech the child can follow. Thinker IDs and source references stay in the data and this document.
- Portraits are 96×96 Hopper-palette pixel portraits, created for this game by PixelLab. They are not copies of any particular painting or photograph.
