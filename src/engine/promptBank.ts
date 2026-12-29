export const pillars = ['Energy & Body', 'Work & Craft', 'People & Friction', 'Mindset & Fear', 'Wins & Gratitude', 'Tomorrow & Action'] as const
export type Pillar = typeof pillars[number]
export type Prompt = { id: string; text: string; group: string }

const groups: Record<string, string[]> = {
  morning: [
    'What did you wake up carrying today?', 'What would make this morning feel unhurried?',
    'What deserves your best attention today?', 'What are you hoping will feel different by tonight?',
    'What is your body telling you this morning?', 'Which thought arrived before you got out of bed?'
  ],
  evening: [
    'What stayed with you after the day ended?', 'When did you feel most like yourself today?',
    'What took more out of you than you expected?', 'What would you like to put down before sleep?',
    'Which small moment would you keep from today?', 'What did today teach you about your limits?'
  ],
  quick: [
    'What’s been on your mind today?', 'What are you feeling right now?',
    'What is taking up the most space in your head?', 'What is one thing you keep returning to?',
    'What feels unfinished today?', 'What is happening beneath the surface?'
  ],
  clarity: [
    'What would that look like in a real moment?', 'Which part of that feels hardest to name?',
    'Can you describe the last time this happened?', 'What do you mean by that in practical terms?',
    'What would someone watching you notice?', 'Which detail changes the meaning of the story?',
    'What is the difference between what happened and what you expected?', 'What are you leaving implicit here?',
    'How would you explain this to a close friend?', 'What feels certain, and what are you guessing?',
    'What is the smallest example you can remember?', 'Which part could you put into one plain sentence?'
  ],
  root: [
    'What happened just before that feeling appeared?', 'What expectation might be underneath that reaction?',
    'When did you first notice this pattern?', 'What need might be going unmet?',
    'What makes this feel important to you?', 'Whose expectations are you measuring yourself against?',
    'What happens in the moment before you pull away?', 'What does that reaction seem to protect?',
    'What might be contributing to the pressure?', 'What tends to make this feeling stronger?',
    'What are you hoping to receive in this situation?', 'What would feel different if the pressure eased?'
  ],
  counter: [
    'Can you remember a recent exception?', 'What evidence might complicate that conclusion?',
    'How would you describe this on a calmer day?', 'What would a fair observer say?',
    'Is there another explanation that fits the facts?', 'What would you tell a friend who believed this?',
    'Which part of this conclusion is within your control?', 'What might you be assuming about the outcome?',
    'When has the opposite been true?', 'What would change your mind about this?',
    'What is the most balanced version of that thought?', 'What is known, and what remains uncertain?'
  ],
  fear: [
    'What outcome are you most afraid of?', 'If that happened, what could you do first?',
    'How likely does that outcome seem, and why?', 'What would make the risk feel manageable?',
    'Who could help if things went badly?', 'What is the cost of waiting another week?',
    'What might a small reversible step look like?', 'What are you protecting by delaying?',
    'What would you try if you could revise it later?', 'What would enough preparation look like?',
    'Which part of the fear is specific and which is imagined?', 'What would you need to feel supported?'
  ],
  'Energy & Body': [
    'How has your energy changed through the day?', 'What has your body been asking for?',
    'When did you feel physically at ease?', 'How did sleep shape your day?',
    'What kind of rest actually helped?', 'How has movement affected your mood?',
    'What did you notice about hunger or fatigue?', 'Where did you feel tension today?',
    'What gave you a little more energy?', 'What drained you unexpectedly?'
  ],
  'Work & Craft': [
    'What work felt meaningful today?', 'Where did your attention get interrupted?',
    'What part of a project is still unresolved?', 'What did you learn while making something?',
    'Which task felt harder than it needed to?', 'What would make your next work session clearer?',
    'What did you finish, even partly?', 'Where did you need more direction?',
    'What are you proud of in your work?', 'What would you change about your process?'
  ],
  'People & Friction': [
    'Which conversation stayed with you?', 'When did you feel understood today?',
    'Was there a moment of tension with someone?', 'What did you wish you had said?',
    'Who made the day easier?', 'Where might a boundary help?',
    'When did you feel connected to someone?', 'What interaction took effort?',
    'What do you wish someone knew about your day?', 'How did you respond to a disagreement?'
  ],
  'Mindset & Fear': [
    'What thought kept looping today?', 'Where did you notice yourself second-guessing?',
    'What did you avoid thinking about?', 'When was it easiest to focus?',
    'What uncertainty is taking up space?', 'Which expectation felt heavy?',
    'What helped you regain perspective?', 'What felt outside your control?',
    'What belief is shaping your choices?', 'Where did you surprise yourself with courage?'
  ],
  'Wins & Gratitude': [
    'What went better than expected?', 'What small win deserves a mention?',
    'Who are you grateful for today?', 'What effort are you glad you made?',
    'What did you handle differently this time?', 'What ordinary thing felt good?',
    'What progress might be easy to overlook?', 'When did you feel quietly proud?',
    'What did someone do that mattered?', 'What is worth remembering from a good moment?'
  ],
  'Tomorrow & Action': [
    'What is one realistic next step?', 'What could you prepare tonight?',
    'What would make tomorrow easier?', 'Which decision can wait, and which cannot?',
    'What could you ask for help with?', 'What deserves a place on tomorrow’s calendar?',
    'What is the smallest way to begin?', 'What would you like to do differently tomorrow?',
    'What obstacle can you plan around?', 'How will you know your next step is complete?'
  ]
}
export const promptBank: Prompt[] = Object.entries(groups).flatMap(([group, texts]) =>
  texts.map((text, index) => ({ id: `${group}:${index}`, text, group })))
