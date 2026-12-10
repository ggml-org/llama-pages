export type CommandWordKind = 'arg' | 'flag' | 'pipe' | 'program' | 'space';

// Splits a one-line shell command into words for highlighting. Splitting on
// spaces is enough for our commands; spaces are kept so the text stays intact.
export function commandWords(text: string): { kind: CommandWordKind; word: string }[] {
	let expectProgram = true;

	return text.split(/( +)/).map((word) => {
		let kind: CommandWordKind = 'arg';

		if (word.trim() === '') {
			kind = 'space';
		} else if (word === '|') {
			kind = 'pipe';
		} else if (expectProgram) {
			kind = 'program';
		} else if (word.startsWith('-')) {
			kind = 'flag';
		}

		if (kind !== 'space') {
			expectProgram = kind === 'pipe';
		}

		return { kind, word };
	});
}
