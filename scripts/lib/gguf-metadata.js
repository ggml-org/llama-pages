// Copied from llama.cpp's tools/ui src/lib/utils/gguf-metadata.ts; change it there first.
// Format: https://github.com/ggml-org/ggml/blob/master/docs/gguf.md

const GGUF_MAGIC = 0x46554747; // "GGUF", little-endian
const TYPE = {
	ARRAY: 9,
	BOOL: 7,
	FLOAT32: 6,
	FLOAT64: 12,
	INT8: 1,
	INT16: 3,
	INT32: 5,
	INT64: 11,
	STRING: 8,
	UINT8: 0,
	UINT16: 2,
	UINT32: 4,
	UINT64: 10
};
/** @type {Record<number, number>} */
const SCALAR_SIZE = {
	[TYPE.BOOL]: 1,
	[TYPE.FLOAT32]: 4,
	[TYPE.FLOAT64]: 8,
	[TYPE.INT8]: 1,
	[TYPE.INT16]: 2,
	[TYPE.INT32]: 4,
	[TYPE.INT64]: 8,
	[TYPE.UINT8]: 1,
	[TYPE.UINT16]: 2,
	[TYPE.UINT32]: 4,
	[TYPE.UINT64]: 8
};

/** @typedef {boolean | number | bigint | string} GgufValue */

/**
 * A GGUF file's scalar and string metadata; a truncated buffer returns the pairs read so far.
 * @param {ArrayBuffer} buffer
 * @returns {Map<string, GgufValue>}
 */
export function readGgufMetadata(buffer) {
	const view = new DataView(buffer);
	const decoder = new TextDecoder();
	/** @type {Map<string, GgufValue>} */
	const metadata = new Map();

	let offset = 0;

	/** @param {number} bytes */
	const fits = (bytes) => offset + bytes <= view.byteLength;
	/** @returns {string | null} */
	const readString = () => {
		if (!fits(8)) {
			return null;
		}

		const length = Number(view.getBigUint64(offset, true));

		if (!fits(8 + length)) {
			return null;
		}

		const text = decoder.decode(new Uint8Array(buffer, offset + 8, length));

		offset += 8 + length;

		return text;
	};
	/**
	 * @param {number} type
	 * @returns {GgufValue | null}
	 */
	const readScalar = (type) => {
		const size = SCALAR_SIZE[type];

		if (size === undefined || !fits(size)) {
			return null;
		}

		const at = offset;

		offset += size;

		switch (type) {
			case TYPE.UINT8:
				return view.getUint8(at);
			case TYPE.INT8:
				return view.getInt8(at);
			case TYPE.UINT16:
				return view.getUint16(at, true);
			case TYPE.INT16:
				return view.getInt16(at, true);
			case TYPE.UINT32:
				return view.getUint32(at, true);
			case TYPE.INT32:
				return view.getInt32(at, true);
			case TYPE.FLOAT32:
				return view.getFloat32(at, true);
			case TYPE.BOOL:
				return view.getUint8(at) !== 0;
			case TYPE.UINT64:
				return view.getBigUint64(at, true);
			case TYPE.INT64:
				return view.getBigInt64(at, true);
			default:
				return view.getFloat64(at, true);
		}
	};
	// moves past an array's elements; false when the buffer ends inside it
	const skipArray = () => {
		if (!fits(12)) {
			return false;
		}

		const type = view.getUint32(offset, true);
		const count = Number(view.getBigUint64(offset + 4, true));

		offset += 12;

		for (let i = 0; i < count; i++) {
			const value = type === TYPE.STRING ? readString() : readScalar(type);

			if (value === null) {
				return false;
			}
		}

		return true;
	};

	// magic, version, tensor count, metadata count
	if (!fits(24) || view.getUint32(0, true) !== GGUF_MAGIC) {
		return metadata;
	}

	const count = Number(view.getBigUint64(16, true));

	offset = 24;

	for (let i = 0; i < count; i++) {
		const key = readString();

		if (key === null || !fits(4)) {
			break;
		}

		const type = view.getUint32(offset, true);

		offset += 4;

		if (type === TYPE.ARRAY) {
			if (!skipArray()) {
				break;
			}

			continue;
		}

		const value = type === TYPE.STRING ? readString() : readScalar(type);

		if (value === null) {
			break;
		}

		metadata.set(key, value);
	}

	return metadata;
}
