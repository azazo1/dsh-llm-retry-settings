// src/shared.ts
var PACKAGE_NAME = "dsh-llm-retry-settings";
var ENTRY_ID = "llm-retry-settings";
var PRODUCER_ID = "dsh-llm-retry";
var STATS_PATH = "/api/dsh-llm-retry-settings/stats";
var LOG_PATH = "/api/dsh-llm-retry-settings/log";
var OVERRIDE_INHERIT = -1;
var OVERRIDE_MAX_ROWS = 20;
var DEFAULT_RETRYABLE_CODES = ["EMPTY_RESPONSE", "INVALID_TOOL_ARGUMENTS", "RATE_LIMIT", "SERVER", "TIMEOUT", "TRANSPORT"];
var DEFAULT_CONTINUATION_PROMPT = "\u4E0A\u4E00\u6761\u56DE\u590D\u56E0\u8FBE\u5230\u8F93\u51FA token \u4E0A\u9650\u88AB\u622A\u65AD\u3002\u8BF7\u4ECE\u4E2D\u65AD\u5904\u76F4\u63A5\u7EE7\u7EED\u8F93\u51FA\uFF0C\u4E0D\u8981\u91CD\u590D\u5DF2\u7ECF\u8F93\u51FA\u7684\u5185\u5BB9\uFF0C\u4E5F\u4E0D\u8981\u91CD\u65B0\u5F00\u5934\u3002";
var DEFAULT_REPEAT_CONTINUATION_PROMPT = "\u4E0A\u4E00\u6761\u56DE\u590D\u56E0\u8FDE\u7EED\u91CD\u590D\u8F93\u51FA\u88AB\u81EA\u52A8\u4E2D\u6B62. \u8BF7\u505C\u6B62\u91CD\u590D\u5DF2\u7ECF\u8F93\u51FA\u7684\u5185\u5BB9, \u4ECE\u6709\u6548\u5185\u5BB9\u7684\u4E2D\u65AD\u5904\u7EE7\u7EED\u5B8C\u6210\u4EFB\u52A1. \u5982\u679C\u601D\u8003\u9677\u5165\u5FAA\u73AF, \u8BF7\u6362\u4E00\u79CD\u601D\u8DEF\u6216\u76F4\u63A5\u7ED9\u51FA\u7B54\u6848, \u4E0D\u8981\u91CD\u65B0\u5F00\u5934.";
var REPEAT_LIMITS = {
  minRepeats: 3,
  maxRepeats: 20,
  minChars: 64,
  maxChars: 8192
};
var CONFIG_VERSION = 2;
var DEFAULT_ERROR_CONTINUATION_PROMPT = "\u4E0A\u4E00\u8F6E\u8BF7\u6C42\u56E0\u53EF\u6062\u590D\u7684\u4E34\u65F6\u9519\u8BEF\u7ED3\u675F. \u8BF7\u4ECE\u5DF2\u6709\u6709\u6548\u5185\u5BB9\u5904\u7EE7\u7EED\u5B8C\u6210\u4EFB\u52A1, \u4E0D\u8981\u91CD\u590D\u5DF2\u7ECF\u5B8C\u6210\u7684\u64CD\u4F5C. \u82E5\u6CA1\u6709\u6709\u6548\u8F93\u51FA, \u8BF7\u76F4\u63A5\u5B8C\u6210\u539F\u4EFB\u52A1.";
var DEFAULTS = {
  enabled: false,
  maxRetries: 5,
  honorProviderRetryAfter: true,
  maxProviderRetryAfterMs: 6e4,
  initialDelayMs: 500,
  maxDelayMs: 1e4,
  jitterRatio: 0.1,
  retryableCodes: [...DEFAULT_RETRYABLE_CODES],
  autoContinue: false,
  maxContinuations: 2,
  continuationPrompt: "",
  configVersion: CONFIG_VERSION,
  errorContinue: false,
  errorMaxContinuations: 2,
  errorContinuationPrompt: "",
  repeatMode: "off",
  repeatMaxContinuations: 2,
  repeatMinRepeats: 8,
  repeatMinChars: 256,
  repeatContinuationPrompt: "",
  /** provider/model 级策略覆盖; 空数组 = 全部沿用全局值. */
  overrides: []
};

// node_modules/.pnpm/@deepseek-ai+dsh-util-crypto@0.4.0-rc.1_@deepseek-ai+cordis@4.3.0/node_modules/@deepseek-ai/dsh-util-crypto/lib/index.js
function randomUUID() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const hex = Array.from(bytes, (byte, index) => {
    return (index === 6 ? byte & 15 | 64 : index === 8 ? byte & 63 | 128 : byte).toString(16).padStart(2, "0");
  }).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// node_modules/.pnpm/@deepseek-ai+dsh-brand@0.4.0-rc.1_@deepseek-ai+cordis@4.3.0/node_modules/@deepseek-ai/dsh-brand/lib/index.js
function brandString(value) {
  return value;
}

// node_modules/.pnpm/@deepseek-ai+dsh-util-values@0.4.0-rc.1_@deepseek-ai+cordis@4.3.0/node_modules/@deepseek-ai/dsh-util-values/lib/index.js
var SIMPLE_ESCAPES = {
  '"': '"',
  "\\": "\\",
  "/": "/",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "	"
};
var CONTENT_ESCAPE = /[\\\u0000-\u001f]/u;
function isWhitespace(c) {
  return c === " " || c === "\n" || c === "\r" || c === "	";
}
function isHex(c) {
  return c >= "0" && c <= "9" || c >= "a" && c <= "f" || c >= "A" && c <= "F";
}
var PartialArguments = class PartialArguments2 {
  /** The view of a call with no arguments available. */
  static EMPTY = PartialArguments2.fromObject({});
  /**
  * View finished argument text without scanning it until a reader asks.
  * @param text - the complete argument JSON text.
  * @returns a sealed view.
  */
  static fromText(text) {
    const view = new PartialArguments2();
    view.append(text);
    view.sealed = true;
    return view;
  }
  /**
  * View an already parsed argument payload, such as a PTC dispatch object.
  * @param value - the parsed argument value.
  * @returns a sealed view; a non-object payload has no fields.
  */
  static fromObject(value) {
    const view = new PartialArguments2();
    view.object = typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
    view.sealed = true;
    return view;
  }
  /**
  * The source: text so far or a parsed object, plus whether it can still grow.
  * These are the only enumerable fields, so two views over the same source
  * compare equal structurally however far each has been read.
  */
  chunks = [];
  object;
  sealed = false;
  #ends = [];
  #size = 0;
  #consumed = 0;
  #mode = "root";
  #escape = false;
  #keyStart = 0;
  #keyEscaped = false;
  #key = "";
  #current = null;
  #nestedEnds = [];
  #nestedInString = false;
  #invalidAt;
  #invalidValue = false;
  #entries = /* @__PURE__ */ new Map();
  #order = [];
  #reads = /* @__PURE__ */ new Map();
  /** Whether this view rejects further appends; does not scan text or register reads. */
  get isSealed() {
    return this.sealed;
  }
  /** Whether indexing or a content read found invalid JSON; unread value contents are not validated. */
  get invalid() {
    this.scan();
    return this.#mode === "invalid" || this.#invalidValue;
  }
  /**
  * Retain streamed argument text without scanning or comparing observed answers.
  * @param fragment - the text following every fragment appended before.
  */
  append(fragment) {
    if (this.sealed) throw new Error("PartialArguments: cannot append to a sealed view");
    if (fragment.length === 0) return;
    this.chunks.push(fragment);
    this.#size += fragment.length;
    this.#ends.push(this.#size);
  }
  /**
  * Reconcile a streamed prefix with authoritative complete text without joining the fragments.
  * @param text - the final argument text, which replaces missing or conflicting deltas.
  * @returns this view sealed with its caches retained when every character matches; otherwise a new sealed view.
  */
  settle(text) {
    if (this.object !== void 0 || text.length !== this.#size) return PartialArguments2.fromText(text);
    let offset = 0;
    for (const chunk of this.chunks) {
      if (!text.startsWith(chunk, offset)) return PartialArguments2.fromText(text);
      offset += chunk.length;
    }
    this.chunks = text.length === 0 ? [] : [text];
    this.#ends = text.length === 0 ? [] : [text.length];
    this.sealed = true;
    return this;
  }
  /**
  * Compare observed answers and advance their publication baseline. Unread views remain unscanned.
  * @returns whether any observed answer changed since its first read or the preceding refresh.
  */
  refresh() {
    if (this.#reads.size === 0) return false;
    this.scan();
    let changed = false;
    let completions = false;
    for (const read of this.#reads.values()) {
      if (read.completion) {
        completions = true;
        continue;
      }
      changed = this.refreshRead(read) || changed;
    }
    if (completions) {
      for (const read of this.#reads.values()) if (read.completion) changed = this.refreshRead(read) || changed;
    }
    if (this.sealed) this.#reads.clear();
    return changed;
  }
  refreshRead(read) {
    const now = read.answer();
    if (Object.is(now, read.last)) return false;
    read.last = now;
    return true;
  }
  /**
  * Check whether no further fields can arrive.
  * @returns whether the outer object closed, indexing failed, or the view is sealed; unread values are not validated.
  */
  closed() {
    return this.remember("closed", "", () => this.closedNow());
  }
  /**
  * List discovered fields in first-appearance order.
  * @returns top-level keys seen so far, in first-appearance order.
  */
  keys() {
    return this.remember("keys", "", () => this.keysNow(), (keys) => keys.length);
  }
  /**
  * Check whether a top-level field has appeared.
  * @param key - argument name.
  * @returns whether the field has appeared (a string opened or another value began).
  */
  has(key) {
    return this.remember("has", key, () => this.hasNow(key));
  }
  /**
  * Check whether a field's closing delimiter has arrived, without validating its contents.
  * @param key - argument name.
  * @returns whether its delimiter arrived and no content reader has reported an error for this value.
  */
  complete(key) {
    return this.remember("complete", key, () => this.completeNow(key));
  }
  /**
  * Read string length without materializing its text.
  * @param key - argument name.
  * @param options - change granularity for a streaming string.
  * @returns decoded UTF-16 length of the string field so far; undefined when absent or not a string.
  */
  stringLength(key, options) {
    const step = Math.max(1, Math.floor(options?.step ?? 1));
    const offset = options?.offset ?? 0;
    return this.remember(`length:${step}:${offset}`, key, () => this.lengthNow(key), (length) => length === void 0 ? void 0 : Math.ceil((length + offset) / step));
  }
  /**
  * Check a string against a decoded UTF-16 length limit without materializing it.
  * @param key - argument name.
  * @param maxLength - decoded UTF-16 limit, floored to at least zero.
  * @returns whether the string is longer than the limit; false when absent or not a string.
  */
  stringExceeds(key, maxLength) {
    const limit = Math.max(0, Math.floor(maxLength));
    return this.remember(`exceeds:${limit}`, key, () => (this.lengthNow(key, limit + 1) ?? 0) > limit);
  }
  /**
  * Read a decoded string, including a streaming prefix.
  * @param key - argument name.
  * @returns the string field's decoded text so far; undefined when absent or not a string.
  */
  text(key) {
    return this.remember("text", key, () => this.textNow(key));
  }
  /**
  * Read at most the first decoded UTF-16 units of a string.
  * @param key - argument name.
  * @param maxLength - maximum decoded UTF-16 length, floored to at least one.
  * @returns the bounded string prefix; undefined when absent or not a string.
  */
  textPrefix(key, maxLength) {
    const limit = Math.max(1, Math.floor(maxLength));
    return this.remember(`prefix:${limit}`, key, () => this.textPrefixNow(key, limit));
  }
  /**
  * Read a completed non-string argument.
  * @param key - argument name.
  * @returns the parsed non-string value once it closed; undefined while open, absent, or a string.
  */
  value(key) {
    return this.remember("value", key, () => this.valueNow(key));
  }
  /** Answer a question and, on a streaming view, remember it for change detection. */
  remember(kind, key, read, comparison) {
    this.scan();
    const result = read();
    if (!this.sealed) {
      const id = `${kind}/${key}`;
      if (!this.#reads.has(id)) this.#reads.set(id, {
        completion: kind === "complete",
        answer: comparison === void 0 ? read : () => comparison(read()),
        last: comparison === void 0 ? result : comparison(result)
      });
    }
    return result;
  }
  closedNow() {
    return this.sealed || this.#mode === "closed" || this.#mode === "invalid";
  }
  keysNow() {
    return this.object === void 0 ? this.#order : Object.keys(this.object);
  }
  hasNow(key) {
    return this.object === void 0 ? this.#entries.has(key) : Object.hasOwn(this.object, key);
  }
  completeNow(key) {
    if (this.object !== void 0) return Object.hasOwn(this.object, key);
    const entry = this.#entries.get(key);
    return entry !== void 0 && entry.end >= 0 && (entry.kind === "string" ? entry.invalidAt === void 0 : !entry.invalid);
  }
  lengthNow(key, limit = Number.POSITIVE_INFINITY) {
    if (this.object !== void 0) {
      const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
      return typeof field === "string" ? field.length : void 0;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "string") return void 0;
    if (entry.text !== void 0 && entry.text.at === entry.end) return entry.text.length;
    const read = entry.length ??= {
      at: entry.start,
      length: 0,
      text: ""
    };
    this.readString(entry, read, limit, false);
    return read.length;
  }
  textNow(key) {
    if (this.object !== void 0) {
      const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
      return typeof field === "string" ? field : void 0;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "string") return void 0;
    if (entry.text === void 0 && entry.end >= 0 && entry.needsDecoding && entry.invalidAt === void 0) {
      let text;
      try {
        text = JSON.parse(`"${this.slice(entry.start, entry.end)}"`);
      } catch (_error) {
      }
      if (text !== void 0) entry.text = {
        at: entry.end,
        length: text.length,
        text
      };
    }
    const read = entry.text ??= {
      at: entry.start,
      length: 0,
      text: ""
    };
    this.readString(entry, read, Number.POSITIVE_INFINITY, true);
    return read.text;
  }
  textPrefixNow(key, maxLength) {
    if (this.object !== void 0) {
      const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
      return typeof field === "string" ? field.slice(0, maxLength) : void 0;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "string") return void 0;
    const prefixes = entry.prefixes ??= /* @__PURE__ */ new Map();
    let read = prefixes.get(maxLength);
    if (read === void 0) {
      read = {
        at: entry.start,
        length: 0,
        text: ""
      };
      prefixes.set(maxLength, read);
    }
    this.readString(entry, read, maxLength, true);
    return read.text;
  }
  valueNow(key) {
    if (this.object !== void 0) {
      if (!Object.hasOwn(this.object, key)) return void 0;
      const field = this.object[key];
      return typeof field === "string" ? void 0 : field;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "value" || entry.end < 0 || entry.invalid) return void 0;
    if (entry.parsed === void 0) try {
      entry.parsed = JSON.parse(this.slice(entry.start, entry.end));
    } catch (_error) {
      entry.invalid = true;
      this.#invalidValue = true;
    }
    return entry.parsed;
  }
  chunkAt(at) {
    let low = 0;
    let high = this.#ends.length;
    while (low < high) {
      const mid = low + high >>> 1;
      if (this.#ends[mid] <= at) low = mid + 1;
      else high = mid;
    }
    return low;
  }
  /** Materialize only a requested range, never the cumulative source. */
  slice(start, end) {
    if (start >= end) return "";
    const first = this.chunkAt(start);
    const last = this.chunkAt(end - 1);
    const base = first === 0 ? 0 : this.#ends[first - 1];
    if (first === last) return this.chunks[first].slice(start - base, end - base);
    const parts = [this.chunks[first].slice(start - base)];
    for (let i = first + 1; i < last; i++) parts.push(this.chunks[i]);
    parts.push(this.chunks[last].slice(0, end - this.#ends[last - 1]));
    return parts.join("");
  }
  readString(entry, read, limit, materialize) {
    const end = Math.min(entry.end < 0 ? this.#consumed : entry.end, entry.invalidAt ?? Number.POSITIVE_INFINITY, this.#invalidAt ?? Number.POSITIVE_INFINITY);
    if (!entry.needsDecoding) {
      const length = Math.min(end - read.at, limit - read.length);
      if (length <= 0) return;
      if (materialize) read.text += this.slice(read.at, read.at + length);
      read.at += length;
      read.length += length;
      return;
    }
    let chunkIndex = this.chunkAt(read.at);
    while (read.at < end && read.length < limit) {
      const base = chunkIndex === 0 ? 0 : this.#ends[chunkIndex - 1];
      const chunk = this.chunks[chunkIndex];
      const remaining = chunk.slice(read.at - base, Math.min(chunk.length, end - base));
      const boundary = remaining.search(CONTENT_ESCAPE);
      const length = Math.min(boundary < 0 ? remaining.length : boundary, limit - read.length);
      if (length > 0) {
        if (materialize) read.text += remaining.slice(0, length);
        read.at += length;
        read.length += length;
        if (read.at === base + chunk.length) chunkIndex++;
        continue;
      }
      const type = remaining.length > 1 ? remaining[1] : read.at + 1 < end ? this.chunks[chunkIndex + 1][0] : void 0;
      let decoded;
      let width = 2;
      if (remaining[0] === "\\" && type === void 0 && entry.end < 0) return;
      if (remaining[0] === "\\" && type === "u") {
        const hex = this.slice(read.at + 2, Math.min(end, read.at + 6));
        let valid = true;
        for (let i = 0; i < hex.length; i++) if (!isHex(hex[i])) valid = false;
        if (valid) {
          if (hex.length < 4 && entry.end < 0) return;
          if (hex.length === 4) decoded = String.fromCharCode(Number.parseInt(hex, 16));
        }
        width = 6;
      } else if (remaining[0] === "\\" && type !== void 0) decoded = SIMPLE_ESCAPES[type];
      if (decoded === void 0) {
        entry.invalidAt = read.at;
        this.#invalidValue = true;
        return;
      }
      if (materialize) read.text += decoded;
      read.length++;
      read.at += width;
      while (chunkIndex < this.chunks.length && read.at >= this.#ends[chunkIndex]) chunkIndex++;
    }
  }
  /** Locate new field ranges without decoding or parsing their contents. */
  scan() {
    if (this.object !== void 0 || this.#consumed === this.#size) return;
    for (let i = this.chunkAt(this.#consumed); i < this.chunks.length && this.#invalidAt === void 0; i++) {
      const pending = this.chunks[i];
      const base = i === 0 ? 0 : this.#ends[i - 1];
      for (let index = this.#consumed - base; index < pending.length && this.#mode !== "invalid"; index++) {
        if (this.#mode === "string" || this.#mode === "nested" && this.#nestedInString) {
          const end = this.stringBoundary(pending, index);
          this.#consumed += end - index;
          index = end;
          if (index === pending.length) break;
        }
        this.step(pending[index], this.#consumed);
        this.#consumed++;
      }
    }
  }
  /** Only raw quotes and their preceding backslash runs can terminate a string. */
  stringBoundary(fragment, start) {
    let at = start;
    while (true) {
      const quote = fragment.indexOf('"', at);
      const end = quote < 0 ? fragment.length : quote;
      if (this.#mode === "string") {
        const entry = this.#current;
        if (!entry.needsDecoding && CONTENT_ESCAPE.test(fragment.slice(at, end))) entry.needsDecoding = true;
      }
      let slashStart = end;
      while (slashStart > at && fragment[slashStart - 1] === "\\") slashStart--;
      const escaped = (end - slashStart) % 2 === 1 !== (slashStart === at && this.#escape);
      this.#escape = quote < 0 && escaped;
      if (quote < 0 || !escaped) return end;
      at = quote + 1;
    }
  }
  step(c, at) {
    switch (this.#mode) {
      case "root":
        if (isWhitespace(c)) return;
        if (c === "{") {
          this.#mode = "key-or-end";
          return;
        }
        this.fail();
        return;
      case "key-or-end":
        if (isWhitespace(c)) return;
        if (c === "}") {
          this.#mode = "closed";
          return;
        }
        if (c === '"') {
          this.beginKey(at);
          return;
        }
        this.fail();
        return;
      case "key-only":
        if (isWhitespace(c)) return;
        if (c === '"') {
          this.beginKey(at);
          return;
        }
        this.fail();
        return;
      case "key":
        this.stepKey(c, at);
        return;
      case "colon":
        if (isWhitespace(c)) return;
        if (c === ":") {
          this.#mode = "value";
          return;
        }
        this.fail();
        return;
      case "value":
        this.beginValue(c, at);
        return;
      case "string": {
        const entry = this.#current;
        entry.end = at;
        this.#current = null;
        this.#mode = "comma-or-end";
        return;
      }
      case "scalar":
        this.stepScalar(c, at);
        return;
      case "nested":
        this.stepNested(c, at);
        return;
      case "comma-or-end":
        if (isWhitespace(c)) return;
        if (c === ",") {
          this.#mode = "key-only";
          return;
        }
        if (c === "}") {
          this.#mode = "closed";
          return;
        }
        this.fail();
        return;
      case "closed":
        if (isWhitespace(c)) return;
        this.fail();
        return;
      /* v8 ignore next 2 -- scan() stops stepping once the view is invalid. */
      case "invalid":
        return;
      /* v8 ignore next 2 -- Every scanner mode has a handler above. */
      default:
        assertNever(this.#mode);
    }
  }
  fail() {
    this.#invalidAt = this.#consumed;
    this.#mode = "invalid";
    this.#current = null;
  }
  beginKey(at) {
    this.#mode = "key";
    this.#keyStart = at + 1;
    this.#keyEscaped = false;
    this.#escape = false;
  }
  stepKey(c, at) {
    if (c < " ") {
      this.fail();
      return;
    }
    if (this.#escape) {
      this.#escape = false;
      return;
    }
    if (c === "\\") {
      this.#escape = true;
      this.#keyEscaped = true;
      return;
    }
    if (c !== '"') return;
    const raw = this.slice(this.#keyStart, at);
    if (this.#keyEscaped) try {
      this.#key = JSON.parse(`"${raw}"`);
    } catch (_error) {
      this.fail();
      return;
    }
    else this.#key = raw;
    this.#mode = "colon";
  }
  open(entry) {
    if (!this.#entries.has(this.#key)) this.#order.push(this.#key);
    this.#entries.set(this.#key, entry);
    this.#current = entry;
  }
  beginValue(c, at) {
    if (isWhitespace(c)) return;
    if (c === '"') {
      this.open({
        kind: "string",
        start: at + 1,
        end: -1,
        needsDecoding: false,
        invalidAt: void 0,
        length: void 0,
        text: void 0,
        prefixes: void 0
      });
      this.#escape = false;
      this.#mode = "string";
      return;
    }
    if (c === "}" || c === "," || c === ":" || c === "]") {
      this.fail();
      return;
    }
    this.open({
      kind: "value",
      start: at,
      end: -1,
      parsed: void 0,
      invalid: false
    });
    if (c === "{" || c === "[") {
      this.#mode = "nested";
      this.#nestedEnds = [c === "{" ? "}" : "]"];
      this.#nestedInString = false;
      this.#escape = false;
      return;
    }
    this.#mode = "scalar";
  }
  stepScalar(c, at) {
    if (c !== "," && c !== "}" && !isWhitespace(c)) return;
    this.closeValue(at);
    this.#mode = c === "," ? "key-only" : c === "}" ? "closed" : "comma-or-end";
  }
  stepNested(c, at) {
    if (this.#nestedInString) {
      this.#nestedInString = false;
      return;
    }
    if (c === '"') {
      this.#nestedInString = true;
      return;
    }
    if (c === "{" || c === "[") {
      this.#nestedEnds.push(c === "{" ? "}" : "]");
      return;
    }
    if (c === "}" || c === "]") {
      if (this.#nestedEnds.pop() !== c) {
        this.fail();
        return;
      }
      if (this.#nestedEnds.length === 0) {
        this.closeValue(at + 1);
        this.#mode = "comma-or-end";
      }
    }
  }
  closeValue(end) {
    const entry = this.#current;
    entry.end = end;
    this.#current = null;
  }
};
function assertNever(value, context) {
  const rendered = JSON.stringify(value) ?? String(value);
  throw new Error(`unreachable variant${context ? ` in ${context}` : ""}: ${rendered}`);
}
function deepFreeze(value) {
  const seen = /* @__PURE__ */ new WeakSet();
  const pending = [{
    kind: "visit",
    node: value
  }];
  while (pending.length > 0) {
    const task = pending.pop();
    if (task === void 0) continue;
    if (task.kind === "property") {
      pending.push({
        kind: "visit",
        node: task.source[task.key]
      });
      continue;
    }
    const node = task.node;
    if (node === null || typeof node !== "object") continue;
    if (node instanceof AbortSignal) continue;
    if (seen.has(node)) continue;
    seen.add(node);
    Object.freeze(node);
    const keys = Object.keys(node);
    for (let index = keys.length - 1; index >= 0; index--) {
      const key = keys[index];
      if (key === void 0) continue;
      pending.push({
        kind: "property",
        source: node,
        key
      });
    }
  }
  return value;
}

// node_modules/.pnpm/@deepseek-ai+dsh-llm@0.4.0-rc.1_@deepseek-ai+cordis@4.3.0_@deepseek-ai+dsh-error@0.4.0-rc.1_@deepseek-ai+cordis@4.3.0_/node_modules/@deepseek-ai/dsh-llm/lib/types/error.js
var LLM_FAILURE_CODES = {
  ABORTED: {},
  ACCOUNT_QUOTA: {},
  ACCOUNT_SIGN_IN_REQUIRED: {},
  ACCOUNT_TOKEN_INVALID: {},
  AUTH: {},
  CLIENT_UPGRADE_REQUIRED: {},
  CONTENT_REFUSED: {},
  CONTEXT_WINDOW_EXCEEDED: {},
  DISCOVERY_FAILED: {},
  DISCOVERY_UNSUPPORTED: {},
  DUPLICATE_ADAPTER: {},
  DUPLICATE_DIRECTORY: {},
  DUPLICATE_DISCOVERY: {},
  EMPTY_RESPONSE: { retryChoice: true },
  FILES_API: {},
  IMAGE_OFFLOAD_REQUIRED: {},
  INVALID_ADAPTER: {},
  INVALID_CATALOG: {},
  INVALID_CONFIG: {},
  INVALID_CREDENTIAL: {},
  INVALID_DIRECTORY: {},
  INVALID_DISCOVERY: {},
  INVALID_MODEL_CONTEXT: {},
  INVALID_MODEL_INFO: {},
  INVALID_MODEL_MAX_TOKENS: {},
  INVALID_MODEL_REASONING: {},
  INVALID_PREPARED_CALL: {},
  INVALID_REPLAY_STATE: {},
  INVALID_REQUEST: {},
  INVALID_RESPONSE: {},
  // Completed tool-call arguments are invalid JSON or not an object. The attempt fails before
  // any tool runs; a new request samples fresh output. Protocol violations stay MALFORMED_RESPONSE.
  INVALID_TOOL_ARGUMENTS: { retryChoice: true },
  MALFORMED_RESPONSE: { retryChoice: true },
  MISSING_CREDENTIAL: {},
  MODEL_SWITCH_COMPACTION_FAILED: {},
  MODEL_UNSUPPORTED: {},
  NO_ADAPTER: {},
  NO_CREDENTIAL_STORE: {},
  NO_DISCOVERY: {},
  PI_AI_ERROR: {},
  QUOTA: { retryChoice: true },
  RATE_LIMIT: { retryChoice: true },
  REGISTRATION_DISPOSED: {},
  REQUEST_EXTENSION: {},
  REQUEST_HEADERS: {},
  SERVER: { retryChoice: true },
  STREAM_CLOSED: { retryChoice: true },
  TIMEOUT: { retryChoice: true },
  TRANSPORT: { retryChoice: true },
  UNKNOWN: {},
  UNKNOWN_MODEL: {},
  UNSTORABLE_PROVIDER_ID: {},
  UNSUPPORTED_CONTENT: {},
  UNSUPPORTED_OPTION: {},
  UNSUPPORTED_REASONING_EFFORT: {}
};
var RETRY_CODE_CHOICES = Object.freeze(Object.keys(LLM_FAILURE_CODES).filter((code) => "retryChoice" in LLM_FAILURE_CODES[code]));
var STRUCTURED_CONTEXT_OVERFLOW = new RegExp(String.raw`(?:^|[^a-z0-9])context[\s_-](?:length|window)[\s_-]` + String.raw`(?:exceed(?:ed|s)?|overflow(?:ed)?|limit[\s_-]exceeded)(?:$|[^a-z0-9])`, "i");
var TOO_LARGE_FOR_CONTEXT = new RegExp(String.raw`\b(?:request|prompt|input|messages?)\s+(?:is\s+|are\s+)?` + String.raw`too\s+(?:large|long)\s+for\s+(?:(?:this|the)\s+)?` + String.raw`(?:model(?:'s)?\s+)?context(?:\s+window)?\b`, "i");
var EXCEEDS_MODEL_CONTEXT = new RegExp(String.raw`\b(?:input|prompt|request|messages?)\b.{0,40}` + String.raw`\b(?:exceed(?:s|ed)?|overflows?|is\s+larger\s+than)\b.{0,40}` + String.raw`\b(?:the\s+)?(?:model(?:'s)?\s+)?context(?:\s+(?:length|window))?\b`, "i");

// node_modules/.pnpm/@deepseek-ai+dsh-llm@0.4.0-rc.1_@deepseek-ai+cordis@4.3.0_@deepseek-ai+dsh-error@0.4.0-rc.1_@deepseek-ai+cordis@4.3.0_/node_modules/@deepseek-ai/dsh-llm/lib/types/message.js
function createMessage(input) {
  return deepFreeze(structuredClone({
    ...input,
    id: brandString(randomUUID())
  }));
}
function createUserMessage(input) {
  return createMessage({
    ...input,
    role: "user"
  });
}

// src/host/recovery-policy.ts
function recoveryPolicy(config, kind) {
  const enabled = kind === "token" ? config.autoContinue : kind === "repeat" ? config.repeatMode === "continue" : config.errorContinue;
  const limit = kind === "token" ? config.maxContinuations : kind === "repeat" ? config.repeatMaxContinuations : config.errorMaxContinuations;
  const custom = (kind === "token" ? config.continuationPrompt : kind === "repeat" ? config.repeatContinuationPrompt : config.errorContinuationPrompt).trim();
  const fallback = kind === "token" ? DEFAULT_CONTINUATION_PROMPT : kind === "repeat" ? DEFAULT_REPEAT_CONTINUATION_PROMPT : DEFAULT_ERROR_CONTINUATION_PROMPT;
  return { enabled, limit, prompt: custom || fallback, custom: custom !== "" };
}

// src/host/diag.ts
import { appendFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";

// src/host/config.ts
import { homedir } from "node:os";
import { join } from "node:path";

// node_modules/.pnpm/@deepseek-ai+cosmokit@1.11.0/node_modules/@deepseek-ai/cosmokit/lib/index.js
function isNullable(value) {
  return value === null || value === void 0;
}
function isPlainObject(data) {
  return data && typeof data === "object" && !Array.isArray(data);
}
function filterKeys(object, filter) {
  return Object.fromEntries(Object.entries(object).filter(([key, value]) => filter(key, value)));
}
function mapValues(object, transform) {
  return Object.fromEntries(Object.entries(object).map(([key, value]) => [key, transform(value, key)]));
}
function pick(source, keys, forced) {
  if (!keys) return { ...source };
  const result = {};
  for (const key of keys) if (forced || source[key] !== void 0) result[key] = source[key];
  return result;
}
var write = /* @__PURE__ */ Symbol.for("cosmokit.volatile.write");
function snapshot(value, ancestors = /* @__PURE__ */ new Set()) {
  if (typeof value === "function") throw new TypeError("volatile config cannot contain functions");
  if (value === null || typeof value !== "object") return value;
  if (ancestors.has(value)) throw new TypeError("volatile config cannot contain cycles");
  ancestors.add(value);
  try {
    if (Array.isArray(value)) return Object.freeze(value.map((item) => snapshot(item, ancestors)));
    if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) throw new TypeError("volatile config objects must be plain objects or arrays");
    return Object.freeze(Object.fromEntries(Object.entries(value).map(([key, item]) => [key, snapshot(item, ancestors)])));
  } finally {
    ancestors.delete(value);
  }
}
function createVolatile(value) {
  let current = snapshot(value);
  return Object.freeze({
    get: () => current,
    [write]: (value2) => {
      current = value2;
    }
  });
}
function isVolatile(value) {
  return typeof value === "object" && value !== null && write in value;
}
function is(type, value) {
  if (arguments.length === 1) return (value2) => is(type, value2);
  return type in globalThis && value instanceof globalThis[type] || Object.prototype.toString.call(value).slice(8, -1) === type;
}
function isArrayBufferLike(value) {
  return is("ArrayBuffer", value) || is("SharedArrayBuffer", value);
}
function isArrayBufferSource(value) {
  return isArrayBufferLike(value) || ArrayBuffer.isView(value);
}
var Binary;
(function(Binary2) {
  Binary2.is = isArrayBufferLike;
  Binary2.isSource = isArrayBufferSource;
  function fromSource(source) {
    if (ArrayBuffer.isView(source)) return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
    else return source;
  }
  Binary2.fromSource = fromSource;
  function toBase64(source) {
    source = fromSource(source);
    if (typeof Buffer !== "undefined") return Buffer.from(source).toString("base64");
    let binary = "";
    const bytes = new Uint8Array(source);
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }
  Binary2.toBase64 = toBase64;
  function fromBase64(source) {
    if (typeof Buffer !== "undefined") return fromSource(Buffer.from(source, "base64"));
    return Uint8Array.from(atob(source), (c) => c.charCodeAt(0));
  }
  Binary2.fromBase64 = fromBase64;
  function toHex(source) {
    source = fromSource(source);
    if (typeof Buffer !== "undefined") return Buffer.from(source).toString("hex");
    return Array.from(new Uint8Array(source), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  Binary2.toHex = toHex;
  function fromHex(source) {
    if (typeof Buffer !== "undefined") return fromSource(Buffer.from(source, "hex"));
    const hex = source.length % 2 === 0 ? source : source.slice(0, source.length - 1);
    const buffer = [];
    for (let i = 0; i < hex.length; i += 2) buffer.push(parseInt(`${hex[i]}${hex[i + 1]}`, 16));
    return Uint8Array.from(buffer).buffer;
  }
  Binary2.fromHex = fromHex;
})(Binary || (Binary = {}));
var base64ToArrayBuffer = Binary.fromBase64;
var arrayBufferToBase64 = Binary.toBase64;
var hexToArrayBuffer = Binary.fromHex;
var arrayBufferToHex = Binary.toHex;
function clone(source, refs = /* @__PURE__ */ new Map()) {
  if (!source || typeof source !== "object") return source;
  if (is("Date", source)) return new Date(source.valueOf());
  if (is("RegExp", source)) return new RegExp(source.source, source.flags);
  if (isArrayBufferLike(source)) return source.slice(0);
  if (ArrayBuffer.isView(source)) return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
  const cached = refs.get(source);
  if (cached) return cached;
  if (Array.isArray(source)) {
    const result2 = [];
    refs.set(source, result2);
    source.forEach((value, index) => {
      result2[index] = Reflect.apply(clone, null, [value, refs]);
    });
    return result2;
  }
  const result = Object.create(Object.getPrototypeOf(source));
  refs.set(source, result);
  for (const key of Reflect.ownKeys(source)) {
    const descriptor = { ...Reflect.getOwnPropertyDescriptor(source, key) };
    if ("value" in descriptor) descriptor.value = Reflect.apply(clone, null, [descriptor.value, refs]);
    Reflect.defineProperty(result, key, descriptor);
  }
  return result;
}
function deepEqual(a, b, strict) {
  const ancestors = /* @__PURE__ */ new Set();
  function compare(a2, b2) {
    if (a2 === b2) return true;
    if (isVolatile(a2) || isVolatile(b2)) return isVolatile(a2) && isVolatile(b2);
    if (!strict && isNullable(a2) && isNullable(b2)) return true;
    if (typeof a2 !== typeof b2 || typeof a2 !== "object" || !a2 || !b2) return false;
    if (ancestors.has(a2)) return false;
    function check(test, then) {
      return test(a2) ? test(b2) ? then(a2, b2) : false : test(b2) ? false : void 0;
    }
    ancestors.add(a2);
    try {
      return check(Array.isArray, (a3, b3) => {
        if (a3.length !== b3.length) return false;
        for (let index = 0; index < a3.length; index++) if (!compare(a3[index], b3[index])) return false;
        return true;
      }) ?? check(is("Date"), (a3, b3) => a3.valueOf() === b3.valueOf()) ?? check(is("URL"), (a3, b3) => a3.href === b3.href) ?? check(is("RegExp"), (a3, b3) => a3.source === b3.source && a3.flags === b3.flags) ?? check(isArrayBufferLike, (a3, b3) => {
        if (a3.byteLength !== b3.byteLength) return false;
        const viewA = new Uint8Array(a3);
        const viewB = new Uint8Array(b3);
        for (let i = 0; i < viewA.length; i++) if (viewA[i] !== viewB[i]) return false;
        return true;
      }) ?? ((!strict || [a2, b2].every((value) => Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) && Object.keys({
        ...a2,
        ...b2
      }).every((key) => compare(a2[key], b2[key])));
    } finally {
      ancestors.delete(a2);
    }
  }
  return compare(a, b);
}
var Time;
(function(Time2) {
  Time2.millisecond = 1;
  Time2.second = 1e3;
  Time2.minute = Time2.second * 60;
  Time2.hour = Time2.minute * 60;
  Time2.day = Time2.hour * 24;
  Time2.week = Time2.day * 7;
  let timezoneOffset = (/* @__PURE__ */ new Date()).getTimezoneOffset();
  function setTimezoneOffset(offset) {
    timezoneOffset = offset;
  }
  Time2.setTimezoneOffset = setTimezoneOffset;
  function getTimezoneOffset() {
    return timezoneOffset;
  }
  Time2.getTimezoneOffset = getTimezoneOffset;
  function getDateNumber(date2 = /* @__PURE__ */ new Date(), offset) {
    if (typeof date2 === "number") date2 = new Date(date2);
    if (offset === void 0) offset = timezoneOffset;
    return Math.floor((date2.valueOf() / Time2.minute - offset) / 1440);
  }
  Time2.getDateNumber = getDateNumber;
  function fromDateNumber(value, offset) {
    const date2 = new Date(value * Time2.day);
    if (offset === void 0) offset = timezoneOffset;
    return new Date(+date2 + offset * Time2.minute);
  }
  Time2.fromDateNumber = fromDateNumber;
  const numeric = /\d+(?:\.\d+)?/.source;
  const timeRegExp = new RegExp(`^${[
    "w(?:eek(?:s)?)?",
    "d(?:ay(?:s)?)?",
    "h(?:our(?:s)?)?",
    "m(?:in(?:ute)?(?:s)?)?",
    "s(?:ec(?:ond)?(?:s)?)?"
  ].map((unit) => `(${numeric}${unit})?`).join("")}$`);
  function parseTime(source) {
    const capture = timeRegExp.exec(source);
    if (!capture) return 0;
    return (parseFloat(capture[1]) * Time2.week || 0) + (parseFloat(capture[2]) * Time2.day || 0) + (parseFloat(capture[3]) * Time2.hour || 0) + (parseFloat(capture[4]) * Time2.minute || 0) + (parseFloat(capture[5]) * Time2.second || 0);
  }
  Time2.parseTime = parseTime;
  function parseDate(date2) {
    const parsed = parseTime(date2);
    if (parsed) date2 = Date.now() + parsed;
    else if (/^\d{1,2}(:\d{1,2}){1,2}$/.test(date2)) date2 = `${(/* @__PURE__ */ new Date()).toLocaleDateString()}-${date2}`;
    else if (/^\d{1,2}-\d{1,2}-\d{1,2}(:\d{1,2}){1,2}$/.test(date2)) date2 = `${(/* @__PURE__ */ new Date()).getFullYear()}-${date2}`;
    return date2 ? new Date(date2) : /* @__PURE__ */ new Date();
  }
  Time2.parseDate = parseDate;
  function format(ms) {
    const abs = Math.abs(ms);
    if (abs >= Time2.day - Time2.hour / 2) return Math.round(ms / Time2.day) + "d";
    else if (abs >= Time2.hour - Time2.minute / 2) return Math.round(ms / Time2.hour) + "h";
    else if (abs >= Time2.minute - Time2.second / 2) return Math.round(ms / Time2.minute) + "m";
    else if (abs >= Time2.second) return Math.round(ms / Time2.second) + "s";
    return ms + "ms";
  }
  Time2.format = format;
  function toDigits(source, length = 2) {
    return source.toString().padStart(length, "0");
  }
  Time2.toDigits = toDigits;
  function template(template2, time = /* @__PURE__ */ new Date()) {
    return template2.replace("yyyy", time.getFullYear().toString()).replace("yy", time.getFullYear().toString().slice(2)).replace("MM", toDigits(time.getMonth() + 1)).replace("dd", toDigits(time.getDate())).replace("hh", toDigits(time.getHours())).replace("mm", toDigits(time.getMinutes())).replace("ss", toDigits(time.getSeconds())).replace("SSS", toDigits(time.getMilliseconds(), 3));
  }
  Time2.template = template;
})(Time || (Time = {}));

// node_modules/.pnpm/@deepseek-ai+schemastery@3.21.0/node_modules/@deepseek-ai/schemastery/lib/index.mjs
var kSchema = /* @__PURE__ */ Symbol.for("schemastery");
var kValidationError = /* @__PURE__ */ Symbol.for("ValidationError");
globalThis.__schemastery_index__ ??= 0;
globalThis.__schemastery_refs__ = void 0;
var ValidationError = class extends TypeError {
  options;
  name = "ValidationError";
  constructor(message, options) {
    let prefix = "$";
    for (const segment of options.path || []) if (typeof segment === "string") prefix += "." + segment;
    else if (typeof segment === "number") prefix += "[" + segment + "]";
    else if (typeof segment === "symbol") prefix += `[Symbol(${segment.toString()})]`;
    if (prefix.startsWith(".")) prefix = prefix.slice(1);
    super((prefix === "$" ? "" : `${prefix} `) + message);
    this.options = options;
  }
  static is(error) {
    return !!error?.[kValidationError];
  }
};
Object.defineProperty(ValidationError.prototype, kValidationError, { value: true });
var Schema = function(options) {
  const schema = function(data, options2 = {}) {
    return Schema.resolve(data, schema, options2)[0];
  };
  if (options.refs) {
    const refs = mapValues(options.refs, (options2) => new Schema(options2));
    const getRef = (uid) => refs[uid];
    for (const key in refs) {
      const options2 = refs[key];
      options2.sKey = getRef(options2.sKey);
      options2.inner = getRef(options2.inner);
      options2.list = options2.list && options2.list.map(getRef);
      options2.dict = options2.dict && mapValues(options2.dict, getRef);
    }
    return refs[options.uid];
  }
  Object.assign(schema, options);
  if (typeof schema.callback === "string") try {
    schema.callback = new Function("return " + schema.callback)();
  } catch {
  }
  Object.defineProperty(schema, "uid", { value: globalThis.__schemastery_index__++ });
  Object.setPrototypeOf(schema, Schema.prototype);
  schema.meta ||= {};
  schema.toString = schema.toString.bind(schema);
  return schema;
};
Schema.prototype = Object.create(Function.prototype);
Schema.prototype[kSchema] = true;
Object.defineProperty(Schema.prototype, "~standard", { get() {
  return {
    version: 1,
    vendor: "schemastery",
    validate: (value) => {
      try {
        return { value: Schema.resolve(value, this, {})[0] };
      } catch (error) {
        if (ValidationError.is(error)) return { issues: [{
          message: error.message,
          path: error.options.path
        }] };
        throw error;
      }
    }
  };
} });
Schema.ValidationError = ValidationError;
Schema.prototype.toJSON = function toJSON() {
  if (globalThis.__schemastery_refs__) {
    globalThis.__schemastery_refs__[this.uid] ??= JSON.parse(JSON.stringify({ ...this }));
    return this.uid;
  }
  globalThis.__schemastery_refs__ = { [this.uid]: { ...this } };
  globalThis.__schemastery_refs__[this.uid] = JSON.parse(JSON.stringify({ ...this }));
  const result = {
    uid: this.uid,
    refs: globalThis.__schemastery_refs__
  };
  globalThis.__schemastery_refs__ = void 0;
  return result;
};
Schema.prototype.set = function set(key, value) {
  this.dict[key] = value;
  return this;
};
Schema.prototype.push = function push(value) {
  this.list.push(value);
  return this;
};
function mergeDesc(original, messages) {
  const result = typeof original === "string" ? { "": original } : { ...original };
  for (const locale in messages) {
    const value = messages[locale];
    if (value?.$description || value?.$desc) result[locale] = value.$description || value.$desc;
    else if (typeof value === "string") result[locale] = value;
  }
  return result;
}
function getInner(value) {
  return value?.$value ?? value?.$inner;
}
function extractKeys(data) {
  return filterKeys(data ?? {}, (key) => !key.startsWith("$"));
}
Schema.prototype.i18n = function i18n(messages) {
  const schema = Schema(this);
  const desc = mergeDesc(schema.meta.description, messages);
  if (Object.keys(desc).length) schema.meta.description = desc;
  if (schema.dict) schema.dict = mapValues(schema.dict, (inner, key) => {
    return inner.i18n(mapValues(messages, (data) => getInner(data)?.[key] ?? data?.[key]));
  });
  if (schema.list) schema.list = schema.list.map((inner, index) => {
    return inner.i18n(mapValues(messages, (data = {}) => {
      if (Array.isArray(getInner(data))) return getInner(data)[index];
      if (Array.isArray(data)) return data[index];
      return extractKeys(data);
    }));
  });
  if (schema.inner) schema.inner = schema.inner.i18n(mapValues(messages, (data) => {
    if (getInner(data)) return getInner(data);
    return extractKeys(data);
  }));
  if (schema.sKey) schema.sKey = schema.sKey.i18n(mapValues(messages, (data) => data?.$key));
  return schema;
};
Schema.prototype.extra = function extra(key, value) {
  const schema = Schema(this);
  schema.meta = {
    ...schema.meta,
    [key]: value
  };
  return schema;
};
for (const key of [
  "required",
  "disabled",
  "collapse",
  "hidden",
  "loose"
]) Object.assign(Schema.prototype, { [key](value = true) {
  const schema = Schema(this);
  schema.meta = {
    ...schema.meta,
    [key]: value
  };
  return schema;
} });
Schema.prototype.deprecated = function deprecated() {
  const schema = Schema(this);
  schema.meta.badges ||= [];
  schema.meta.badges.push({
    text: "deprecated",
    type: "danger"
  });
  return schema;
};
Schema.prototype.experimental = function experimental() {
  const schema = Schema(this);
  schema.meta.badges ||= [];
  schema.meta.badges.push({
    text: "experimental",
    type: "warning"
  });
  return schema;
};
Schema.prototype.pattern = function pattern(regexp) {
  const schema = Schema(this);
  const pattern2 = pick(regexp, ["source", "flags"]);
  schema.meta = {
    ...schema.meta,
    pattern: pattern2
  };
  return schema;
};
Schema.prototype.simplify = function simplify(value) {
  if (isVolatile(value)) value = value.get();
  if (deepEqual(value, this.meta.default, this.type === "dict")) return null;
  if (isNullable(value)) return value;
  if (this.type === "object" || this.type === "dict") {
    const result = {};
    for (const key in value) {
      const item = (this.type === "object" ? this.dict[key] : this.inner)?.simplify(value[key]);
      if (this.type === "dict" || !isNullable(item)) result[key] = item;
    }
    if (deepEqual(result, this.meta.default, this.type === "dict")) return null;
    return result;
  } else if (this.type === "array" || this.type === "tuple") {
    const result = [];
    value.forEach((value2, index) => {
      const schema = this.type === "array" ? this.inner : this.list[index];
      const item = schema ? schema.simplify(value2) : value2;
      result.push(item);
    });
    return result;
  } else if (this.type === "intersect") {
    const result = {};
    for (const item of this.list) Object.assign(result, item.simplify(value));
    return result;
  } else if (this.type === "union") for (const schema of this.list) try {
    Schema.resolve(value, schema, {});
    return schema.simplify(value);
  } catch {
  }
  return value;
};
Schema.prototype.toString = function toString(inline) {
  return formatters[this.type]?.(this, inline) ?? `Schema<${this.type}>`;
};
Schema.prototype.role = function role(role, extra2) {
  const schema = Schema(this);
  schema.meta = {
    ...schema.meta,
    role,
    extra: extra2
  };
  return schema;
};
for (const key of [
  "default",
  "link",
  "comment",
  "description",
  "max",
  "min",
  "step"
]) Object.assign(Schema.prototype, { [key](value) {
  const schema = Schema(this);
  schema.meta = {
    ...schema.meta,
    [key]: value
  };
  return schema;
} });
Schema.prototype.volatile = function volatile() {
  if (this.meta.volatile) throw new TypeError("volatile schema is already wrapped");
  return this.extra("volatile", true);
};
var resolvers = {};
var checkedVolatile = /* @__PURE__ */ Symbol("checked-volatile-schema");
function validateVolatileSchema(schema, path = [], blocked = false, seen = /* @__PURE__ */ new Map()) {
  const states = seen.get(schema) ?? /* @__PURE__ */ new Set();
  if (states.has(blocked)) return;
  states.add(blocked);
  seen.set(schema, states);
  if (schema.meta?.volatile && blocked) throw new ValidationError("volatile fields require a fixed object path without an enclosing volatile field", { path });
  const nested = blocked || !!schema.meta?.volatile;
  if (schema.dict) for (const [key, child] of Object.entries(schema.dict)) validateVolatileSchema(child, [...path, key], nested, seen);
  if (schema.sKey) validateVolatileSchema(schema.sKey, [...path, "<key>"], true, seen);
  if (schema.inner && (schema.type !== "lazy" || schema.inner[kSchema])) validateVolatileSchema(schema.inner, [...path, "*"], true, seen);
  if (schema.list) for (let index = 0; index < schema.list.length; index++) validateVolatileSchema(schema.list[index], [...path, String(index)], true, seen);
}
Schema.extend = function extend(type, resolve2) {
  resolvers[type] = resolve2;
};
Schema.resolve = function resolve(data, schema, options = {}, strict = false) {
  if (!schema) return [data];
  if (!options[checkedVolatile]) {
    validateVolatileSchema(schema, options.path);
    options = {
      ...options,
      [checkedVolatile]: true
    };
  }
  if (schema.meta?.volatile) {
    const inner = Schema(schema);
    inner.meta = {
      ...schema.meta,
      volatile: false
    };
    const [value, adapted] = Schema.resolve(data, inner, options, strict);
    try {
      return [createVolatile(value), adapted];
    } catch (error) {
      throw new ValidationError(error instanceof Error ? error.message : String(error), options);
    }
  }
  if (options.ignore?.(data, schema)) return [data];
  if (isNullable(data) && schema.type !== "lazy") {
    if (schema.meta.required) throw new ValidationError(`missing required value`, options);
    let current = schema;
    let fallback = schema.meta.default;
    while (current?.type === "intersect" && isNullable(fallback)) {
      current = current.list[0];
      fallback = current?.meta.default;
    }
    if (isNullable(fallback)) return [data];
    data = clone(fallback);
  }
  const callback = resolvers[schema.type];
  if (!callback) throw new ValidationError(`unsupported type "${schema.type}"`, options);
  try {
    return callback(data, schema, options, strict);
  } catch (error) {
    if (!schema.meta.loose) throw error;
    return [schema.meta.default];
  }
};
Schema.from = function from(source) {
  if (isNullable(source)) return Schema.any();
  else if ([
    "string",
    "number",
    "boolean"
  ].includes(typeof source)) return Schema.const(source).required();
  else if (source[kSchema]) return source;
  else if (typeof source === "function") switch (source) {
    case String:
      return Schema.string().required();
    case Number:
      return Schema.number().required();
    case Boolean:
      return Schema.boolean().required();
    case Function:
      return Schema.function().required();
    default:
      return Schema.is(source).required();
  }
  else throw new TypeError(`cannot infer schema from ${source}`);
};
Schema.lazy = function lazy(builder) {
  const toJSON2 = () => {
    if (!schema.inner[kSchema]) {
      schema.inner = schema.builder();
      schema.inner.meta = {
        ...schema.meta,
        ...schema.inner.meta
      };
    }
    return schema.inner.toJSON();
  };
  const schema = new Schema({
    type: "lazy",
    builder,
    inner: { toJSON: toJSON2 }
  });
  return schema;
};
Schema.natural = function natural() {
  return Schema.number().step(1).min(0);
};
Schema.percent = function percent() {
  return Schema.number().step(0.01).min(0).max(1).role("slider");
};
Schema.date = function date() {
  return Schema.union([Schema.is(Date), Schema.transform(Schema.string().role("datetime"), (value, options) => {
    const date2 = new Date(value);
    if (isNaN(+date2)) throw new ValidationError(`invalid date "${value}"`, options);
    return date2;
  }, true)]);
};
Schema.regExp = function regExp(flag = "") {
  return Schema.union([Schema.is(RegExp), Schema.transform(Schema.string().role("regexp", { flag }), (value, options) => {
    try {
      return new RegExp(value, flag);
    } catch (e) {
      throw new ValidationError(e.message, options);
    }
  }, true)]);
};
Schema.arrayBuffer = function arrayBuffer(encoding) {
  return Schema.union([
    Schema.is(ArrayBuffer),
    Schema.is(SharedArrayBuffer),
    Schema.transform(Schema.any(), (value, options) => {
      if (Binary.isSource(value)) return Binary.fromSource(value);
      throw new ValidationError(`expected ArrayBufferSource but got ${value}`, options);
    }, true),
    ...encoding ? [Schema.transform(Schema.string(), (value, options) => {
      try {
        return encoding === "base64" ? Binary.fromBase64(value) : Binary.fromHex(value);
      } catch (e) {
        throw new ValidationError(e.message, options);
      }
    }, true)] : []
  ]);
};
Schema.extend("lazy", (data, schema, options, strict) => {
  if (!schema.inner[kSchema]) {
    schema.inner = schema.builder();
    schema.inner.meta = {
      ...schema.meta,
      ...schema.inner.meta
    };
    validateVolatileSchema(schema.inner, options.path, true);
  }
  return Schema.resolve(data, schema.inner, options, strict);
});
Schema.extend("any", (data) => {
  return [data];
});
Schema.extend("never", (data, _, options) => {
  throw new ValidationError(`expected nullable but got ${data}`, options);
});
Schema.extend("const", (data, { value }, options) => {
  if (deepEqual(data, value)) return [value];
  throw new ValidationError(`expected ${value} but got ${data}`, options);
});
function checkWithinRange(data, meta, description, options, skipMin = false) {
  const { max = Infinity, min = -Infinity } = meta;
  if (data > max) throw new ValidationError(`expected ${description} <= ${max} but got ${data}`, options);
  if (data < min && !skipMin) throw new ValidationError(`expected ${description} >= ${min} but got ${data}`, options);
}
Schema.extend("string", (data, { meta }, options) => {
  if (typeof data !== "string") throw new ValidationError(`expected string but got ${data}`, options);
  if (meta.pattern) {
    const regexp = new RegExp(meta.pattern.source, meta.pattern.flags);
    if (!regexp.test(data)) throw new ValidationError(`expect string to match regexp ${regexp}`, options);
  }
  checkWithinRange(data.length, meta, "string length", options);
  return [data];
});
function decimalShift(data, digits) {
  const str = data.toString();
  if (str.includes("e")) return data * Math.pow(10, digits);
  const index = str.indexOf(".");
  if (index === -1) return data * Math.pow(10, digits);
  const frac = str.slice(index + 1);
  const integer = str.slice(0, index);
  if (frac.length <= digits) return +(integer + frac.padEnd(digits, "0"));
  return +(integer + frac.slice(0, digits) + "." + frac.slice(digits));
}
function isMultipleOf(data, min, step) {
  step = Math.abs(step);
  if (!/^\d+\.\d+$/.test(step.toString())) return (data - min) % step === 0;
  const index = step.toString().indexOf(".");
  const digits = step.toString().slice(index + 1).length;
  return Math.abs(decimalShift(data, digits) - decimalShift(min, digits)) % decimalShift(step, digits) === 0;
}
Schema.extend("number", (data, { meta }, options) => {
  if (typeof data !== "number") throw new ValidationError(`expected number but got ${data}`, options);
  checkWithinRange(data, meta, "number", options);
  const { step } = meta;
  if (step && !isMultipleOf(data, meta.min ?? 0, step)) throw new ValidationError(`expected number multiple of ${step} but got ${data}`, options);
  return [data];
});
Schema.extend("boolean", (data, _, options) => {
  if (typeof data === "boolean") return [data];
  throw new ValidationError(`expected boolean but got ${data}`, options);
});
Schema.extend("bitset", (data, { bits, meta }, options) => {
  let value = 0, keys = [];
  if (typeof data === "number") {
    value = data;
    for (const key in bits) if (data & bits[key]) keys.push(key);
  } else if (Array.isArray(data)) {
    keys = data;
    for (const key of keys) {
      if (typeof key !== "string") throw new ValidationError(`expected string but got ${key}`, options);
      if (key in bits) value |= bits[key];
    }
  } else throw new ValidationError(`expected number or array but got ${data}`, options);
  if (value === meta.default) return [value];
  return [value, keys];
});
Schema.extend("function", (data, _, options) => {
  if (typeof data === "function") return [data];
  throw new ValidationError(`expected function but got ${data}`, options);
});
Schema.extend("is", (data, { constructor }, options) => {
  if (typeof constructor === "function") {
    if (data instanceof constructor) return [data];
    throw new ValidationError(`expected ${constructor.name} but got ${data}`, options);
  } else {
    if (isNullable(data)) throw new ValidationError(`expected ${constructor} but got ${data}`, options);
    let prototype = Object.getPrototypeOf(data);
    while (prototype) {
      if (prototype.constructor?.name === constructor) return [data];
      prototype = Object.getPrototypeOf(prototype);
    }
    throw new ValidationError(`expected ${constructor} but got ${data}`, options);
  }
});
function property(data, key, schema, options) {
  try {
    const [value, adapted] = Schema.resolve(data[key], schema, {
      ...options,
      path: [...options.path || [], key]
    });
    if (adapted !== void 0) data[key] = adapted;
    return value;
  } catch (e) {
    if (!options?.autofix) throw e;
    delete data[key];
    return schema.meta.volatile ? createVolatile(schema.meta.default) : schema.meta.default;
  }
}
Schema.extend("array", (data, { inner, meta }, options) => {
  if (!Array.isArray(data)) throw new ValidationError(`expected array but got ${data}`, options);
  checkWithinRange(data.length, meta, "array length", options, !isNullable(inner.meta.default));
  return [data.map((_, index) => property(data, index, inner, options))];
});
Schema.extend("dict", (data, { inner, sKey }, options, strict) => {
  if (!isPlainObject(data)) throw new ValidationError(`expected object but got ${data}`, options);
  const result = {};
  for (const key in data) {
    let rKey;
    try {
      rKey = Schema.resolve(key, sKey, options)[0];
    } catch (error) {
      if (strict) continue;
      throw error;
    }
    result[rKey] = property(data, key, inner, options);
    data[rKey] = data[key];
    if (key !== rKey) delete data[key];
  }
  return [result];
});
Schema.extend("tuple", (data, { list }, options, strict) => {
  if (!Array.isArray(data)) throw new ValidationError(`expected array but got ${data}`, options);
  const result = list.map((inner, index) => property(data, index, inner, options));
  if (strict) return [result];
  result.push(...data.slice(list.length));
  return [result];
});
function merge(result, data) {
  for (const key in data) {
    if (key in result) continue;
    result[key] = data[key];
  }
}
Schema.extend("object", (data, { dict }, options, strict) => {
  if (!isPlainObject(data)) throw new ValidationError(`expected object but got ${data}`, options);
  const result = {};
  for (const key in dict) {
    const value = property(data, key, dict[key], options);
    if (!isNullable(value) || key in data) result[key] = value;
  }
  if (!strict) merge(result, data);
  return [result];
});
Schema.extend("union", (data, { list, toString: toString2 }, options, strict) => {
  const messages = [];
  for (const inner of list) try {
    return Schema.resolve(data, inner, options, strict);
  } catch (error) {
    messages.push(error);
  }
  throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
});
Schema.extend("intersect", (data, { list, toString: toString2 }, options, strict) => {
  if (!list.length) return [data];
  let result;
  for (const inner of list) {
    const value = Schema.resolve(data, inner, options, true)[0];
    if (isNullable(value)) continue;
    if (isNullable(result)) result = value;
    else if (typeof result !== typeof value) throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
    else if (typeof value === "object") merge(result ??= {}, value);
    else if (result !== value) throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
  }
  if (!strict && isPlainObject(data)) merge(result, data);
  return [result];
});
Schema.extend("transform", (data, { inner, callback, preserve }, options) => {
  const [result, adapted = data] = Schema.resolve(data, inner, options, true);
  if (preserve) return [callback(result)];
  else return [callback(result), callback(adapted)];
});
var formatters = {};
function defineMethod(name2, keys, format) {
  formatters[name2] = format;
  Object.assign(Schema, { [name2](...args) {
    const schema = new Schema({ type: name2 });
    keys.forEach((key, index) => {
      switch (key) {
        case "sKey":
          schema.sKey = args[index] ?? Schema.string();
          break;
        case "inner":
          schema.inner = Schema.from(args[index]);
          break;
        case "list":
          schema.list = args[index].map(Schema.from);
          break;
        case "dict":
          schema.dict = mapValues(args[index], Schema.from);
          break;
        case "bits":
          schema.bits = {};
          for (const key2 in args[index]) {
            if (typeof args[index][key2] !== "number") continue;
            schema.bits[key2] = args[index][key2];
          }
          break;
        case "callback": {
          const callback = schema.callback = args[index];
          callback["toJSON"] ||= () => callback.toString();
          break;
        }
        case "constructor": {
          const constructor = schema.constructor = args[index];
          if (typeof constructor === "function") constructor["toJSON"] ||= () => constructor["name"];
          break;
        }
        default:
          schema[key] = args[index];
      }
    });
    if (name2 === "object" || name2 === "dict") schema.meta.default = {};
    else if (name2 === "array" || name2 === "tuple") schema.meta.default = [];
    else if (name2 === "bitset") schema.meta.default = 0;
    return schema;
  } });
}
defineMethod("is", ["constructor"], ({ constructor }) => {
  if (typeof constructor === "function") return constructor.name;
  else return constructor;
});
defineMethod("any", [], () => "any");
defineMethod("never", [], () => "never");
defineMethod("const", ["value"], ({ value }) => typeof value === "string" ? JSON.stringify(value) : value);
defineMethod("string", [], () => "string");
defineMethod("number", [], () => "number");
defineMethod("boolean", [], () => "boolean");
defineMethod("bitset", ["bits"], () => "bitset");
defineMethod("function", [], () => "function");
defineMethod("array", ["inner"], ({ inner }) => `${inner.toString(true)}[]`);
defineMethod("dict", ["inner", "sKey"], ({ inner, sKey }) => `{ [key: ${sKey.toString()}]: ${inner.toString()} }`);
defineMethod("tuple", ["list"], ({ list }) => `[${list.map((inner) => inner.toString()).join(", ")}]`);
defineMethod("object", ["dict"], ({ dict }) => {
  if (Object.keys(dict).length === 0) return "{}";
  return `{ ${Object.entries(dict).map(([key, inner]) => {
    return `${key}${inner.meta.required ? "" : "?"}: ${inner.toString()}`;
  }).join(", ")} }`;
});
defineMethod("union", ["list"], ({ list }, inline) => {
  const result = list.map(({ toString: format }) => format()).join(" | ");
  return inline ? `(${result})` : result;
});
defineMethod("intersect", ["list"], ({ list }) => {
  return `${list.map((inner) => inner.toString(true)).join(" & ")}`;
});
defineMethod("transform", [
  "inner",
  "callback",
  "preserve"
], ({ inner }, isInner) => inner.toString(isInner));

// src/config-migration.ts
var VOLATILE_WRITE = /* @__PURE__ */ Symbol.for("cosmokit.volatile.write");
function unvol(value) {
  if (value !== null && typeof value === "object" && VOLATILE_WRITE in value) {
    const get = value.get;
    if (typeof get === "function") return get();
  }
  return value;
}
function migrateConfig(raw) {
  if (!raw) return {};
  const next = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, unvol(value)]));
  if (typeof next.configVersion === "number" && next.configVersion >= CONFIG_VERSION) {
    for (const key of ["repeatMode", "repeatMaxContinuations", "errorContinue", "errorMaxContinuations", "errorContinuationPrompt"]) {
      if (Object.hasOwn(next, key) && next[key] === void 0) Object.assign(next, { [key]: DEFAULTS[key] });
    }
    return next;
  }
  next.repeatMode ??= next.repeatDetection === true ? "continue" : DEFAULTS.repeatMode;
  next.repeatMaxContinuations ??= DEFAULTS.repeatMaxContinuations;
  next.errorContinue ??= next.autoContinue === true && next.continueOnError === true;
  next.errorMaxContinuations ??= DEFAULTS.errorMaxContinuations;
  next.errorContinuationPrompt ??= next.continuationPrompt ?? "";
  next.configVersion = CONFIG_VERSION;
  delete next.repeatDetection;
  delete next.continueOnError;
  return next;
}
function migrationPatch(raw) {
  const next = migrateConfig(raw);
  return {
    configVersion: CONFIG_VERSION,
    repeatMode: next.repeatMode,
    repeatMaxContinuations: next.repeatMaxContinuations,
    errorContinue: next.errorContinue,
    errorMaxContinuations: next.errorMaxContinuations,
    errorContinuationPrompt: next.errorContinuationPrompt
  };
}

// src/host/config.ts
var LOG_DIR = (() => {
  const home = process.env["DSH_HOME"] && process.env["DSH_HOME"].trim() !== "" ? process.env["DSH_HOME"].trim() : join(homedir(), ".dsh");
  return join(home, "logs", "dsh-llm-retry-settings");
})();
var LOG_FILE = join(LOG_DIR, "host.log");
var Config = Schema.object({
  enabled: Schema.boolean().default(DEFAULTS.enabled).volatile(),
  honorProviderRetryAfter: Schema.boolean().default(DEFAULTS.honorProviderRetryAfter).volatile(),
  maxProviderRetryAfterMs: Schema.number().step(1).min(1e3).default(DEFAULTS.maxProviderRetryAfterMs).volatile(),
  maxRetries: Schema.number().step(1).min(0).default(DEFAULTS.maxRetries).volatile(),
  initialDelayMs: Schema.number().min(1).default(DEFAULTS.initialDelayMs).volatile(),
  maxDelayMs: Schema.number().min(1).default(DEFAULTS.maxDelayMs).volatile(),
  jitterRatio: Schema.number().min(0).max(1).default(DEFAULTS.jitterRatio).volatile(),
  retryableCodes: Schema.array(Schema.string()).default([...DEFAULTS.retryableCodes]).volatile(),
  autoContinue: Schema.boolean().default(DEFAULTS.autoContinue).volatile(),
  maxContinuations: Schema.number().step(1).min(0).default(DEFAULTS.maxContinuations).volatile(),
  continuationPrompt: Schema.string().default(DEFAULTS.continuationPrompt).volatile(),
  // 旧格式为 1, 迁移后写回 2. 新字段无 Schema 默认, 避免遮住旧配置.
  configVersion: Schema.number().step(1).min(1).max(CONFIG_VERSION).default(1).hidden().volatile(),
  errorContinue: Schema.boolean().volatile(),
  errorMaxContinuations: Schema.number().step(1).min(0).volatile(),
  errorContinuationPrompt: Schema.string().volatile(),
  repeatMode: Schema.union(["off", "stop", "continue"]).volatile(),
  repeatMaxContinuations: Schema.number().step(1).min(0).volatile(),
  continueOnError: Schema.boolean().hidden().volatile(),
  repeatDetection: Schema.boolean().hidden().volatile(),
  repeatMinRepeats: Schema.number().step(1).min(REPEAT_LIMITS.minRepeats).max(REPEAT_LIMITS.maxRepeats).default(DEFAULTS.repeatMinRepeats).volatile(),
  repeatMinChars: Schema.number().step(1).min(REPEAT_LIMITS.minChars).max(REPEAT_LIMITS.maxChars).default(DEFAULTS.repeatMinChars).volatile(),
  repeatContinuationPrompt: Schema.string().default(DEFAULTS.repeatContinuationPrompt).volatile(),
  overrides: Schema.array(
    Schema.object({
      provider: Schema.string().default("*"),
      model: Schema.string().default("*"),
      maxRetries: Schema.number().step(1).min(OVERRIDE_INHERIT).default(OVERRIDE_INHERIT),
      initialDelayMs: Schema.number().step(1).min(OVERRIDE_INHERIT).default(OVERRIDE_INHERIT),
      maxDelayMs: Schema.number().step(1).min(OVERRIDE_INHERIT).default(OVERRIDE_INHERIT),
      jitterRatio: Schema.number().min(OVERRIDE_INHERIT).max(1).default(OVERRIDE_INHERIT)
    })
  ).default([]).volatile(),
  logPath: Schema.string().default(LOG_FILE).volatile()
});
var normCodes = (value) => Array.isArray(value) ? value.filter((code) => typeof code === "string" && code.length > 0) : [];
var asBool = (value) => {
  const raw = unvol(value);
  return typeof raw === "boolean" ? raw : void 0;
};
var asInt = (value, min) => {
  const raw = unvol(value);
  return typeof raw === "number" && Number.isFinite(raw) ? Math.max(min, Math.floor(raw)) : void 0;
};
var asFloat = (value, min, max) => {
  const raw = unvol(value);
  return typeof raw === "number" && Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : void 0;
};
function normOverrides(raw, fallback) {
  if (!Array.isArray(raw)) return fallback.map((row) => ({ ...row }));
  const rows = [];
  for (const item of raw) {
    if (item === null || typeof item !== "object") continue;
    const row = item;
    const provider = typeof row.provider === "string" ? row.provider.trim() : "";
    const model = typeof row.model === "string" ? row.model.trim() : "";
    if (provider === "" && model === "") continue;
    rows.push({
      provider: provider === "" ? "*" : provider,
      model: model === "" ? "*" : model,
      maxRetries: asInt(row.maxRetries, OVERRIDE_INHERIT) ?? OVERRIDE_INHERIT,
      initialDelayMs: asInt(row.initialDelayMs, OVERRIDE_INHERIT) ?? OVERRIDE_INHERIT,
      maxDelayMs: asInt(row.maxDelayMs, OVERRIDE_INHERIT) ?? OVERRIDE_INHERIT,
      jitterRatio: asFloat(row.jitterRatio, OVERRIDE_INHERIT, 1) ?? OVERRIDE_INHERIT
    });
  }
  return rows.slice(0, OVERRIDE_MAX_ROWS);
}
var DEFAULTS_CONFIG = { ...DEFAULTS, logPath: LOG_FILE };
function coerceConfig(raw, fallback) {
  raw = migrateConfig(raw);
  const codes = unvol(raw?.retryableCodes);
  const prompt = unvol(raw?.continuationPrompt);
  const repeatPrompt = unvol(raw?.repeatContinuationPrompt);
  const overrides = unvol(raw?.overrides);
  const logPath = unvol(raw?.logPath);
  const config = {
    enabled: asBool(raw?.enabled) ?? fallback.enabled,
    honorProviderRetryAfter: asBool(raw?.honorProviderRetryAfter) ?? fallback.honorProviderRetryAfter,
    maxProviderRetryAfterMs: asInt(raw?.maxProviderRetryAfterMs, 1e3) ?? fallback.maxProviderRetryAfterMs,
    maxRetries: asInt(raw?.maxRetries, 0) ?? fallback.maxRetries,
    initialDelayMs: asInt(raw?.initialDelayMs, 1) ?? fallback.initialDelayMs,
    maxDelayMs: asInt(raw?.maxDelayMs, 1) ?? fallback.maxDelayMs,
    jitterRatio: asFloat(raw?.jitterRatio, 0, 1) ?? fallback.jitterRatio,
    retryableCodes: Array.isArray(codes) ? normCodes(codes) : [...fallback.retryableCodes],
    autoContinue: asBool(raw?.autoContinue) ?? fallback.autoContinue,
    maxContinuations: asInt(raw?.maxContinuations, 0) ?? fallback.maxContinuations,
    continuationPrompt: typeof prompt === "string" ? prompt : fallback.continuationPrompt,
    configVersion: raw.configVersion ?? fallback.configVersion,
    errorContinue: asBool(raw.errorContinue) ?? fallback.errorContinue,
    errorMaxContinuations: asInt(raw.errorMaxContinuations, 0) ?? fallback.errorMaxContinuations,
    errorContinuationPrompt: typeof raw.errorContinuationPrompt === "string" ? raw.errorContinuationPrompt : fallback.errorContinuationPrompt,
    repeatMode: ["off", "stop", "continue"].includes(raw.repeatMode ?? "") ? raw.repeatMode : fallback.repeatMode,
    repeatMaxContinuations: asInt(raw.repeatMaxContinuations, 0) ?? fallback.repeatMaxContinuations,
    repeatMinRepeats: Math.min(REPEAT_LIMITS.maxRepeats, asInt(raw?.repeatMinRepeats, REPEAT_LIMITS.minRepeats) ?? fallback.repeatMinRepeats),
    repeatMinChars: Math.min(REPEAT_LIMITS.maxChars, asInt(raw?.repeatMinChars, REPEAT_LIMITS.minChars) ?? fallback.repeatMinChars),
    repeatContinuationPrompt: typeof repeatPrompt === "string" ? repeatPrompt : fallback.repeatContinuationPrompt,
    overrides: normOverrides(overrides, fallback.overrides),
    logPath: typeof logPath === "string" && logPath !== "" ? logPath : fallback.logPath
  };
  if (config.initialDelayMs > config.maxDelayMs) config.initialDelayMs = config.maxDelayMs;
  return config;
}
function normalizeConfig(raw) {
  return coerceConfig(raw, DEFAULTS_CONFIG);
}

// src/host/diag.ts
var DIAG_TAG = (() => {
  try {
    const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    if (typeof version === "string" && version) return `v${version}`;
  } catch {
  }
  return "unknown";
})();
var DIAG_MAX_BYTES = 256 * 1024;
var DIAG_DEDUPE_MS = 5e3;
var diagBytes = -1;
var diagLastMessage = "";
var diagLastAt = 0;
var diagSuppressed = 0;
var diagActive = true;
var diagDropped = 0;
function setDiagActive(active) {
  if (active === diagActive) return;
  diagActive = active;
  if (active && diagDropped > 0) {
    const dropped = diagDropped;
    diagDropped = 0;
    diagLastMessage = "";
    diag(`\uFF08\u529F\u80FD\u91CD\u65B0\u5F00\u542F\uFF1A\u6B64\u524D\u5173\u95ED\u671F\u95F4\u7701\u7565\u4E86 ${dropped} \u884C\u8BCA\u65AD\uFF09`);
  }
}
function diag(message) {
  if (!diagActive) {
    diagDropped += 1;
    return;
  }
  const now = Date.now();
  if (message === diagLastMessage && now - diagLastAt < DIAG_DEDUPE_MS) {
    diagSuppressed += 1;
    return;
  }
  const note = diagSuppressed > 0 ? `\uFF08${diagSuppressed} \u6B21\u91CD\u590D\u5DF2\u7701\u7565\uFF09` : "";
  diagSuppressed = 0;
  diagLastMessage = message;
  diagLastAt = now;
  try {
    mkdirSync(LOG_DIR, { recursive: true });
    const line = `${(/* @__PURE__ */ new Date()).toISOString()} ${note}${message}
`;
    const bytes = Buffer.byteLength(line);
    if (diagBytes < 0) {
      try {
        diagBytes = statSync(LOG_FILE).size;
      } catch {
        diagBytes = 0;
      }
    }
    if (diagBytes > DIAG_MAX_BYTES) {
      writeFileSync(LOG_FILE, line);
      diagBytes = bytes;
      return;
    }
    appendFileSync(LOG_FILE, line);
    diagBytes += bytes;
  } catch {
  }
}
function summaryOf(config) {
  return `enabled=${config.enabled} codes=${config.retryableCodes.length} maxRetries=${config.maxRetries} backoff=${config.initialDelayMs}~${config.maxDelayMs}ms jitter=${config.jitterRatio} autoContinue=${config.autoContinue} maxContinuations=${config.maxContinuations} repeatMode=${config.repeatMode} repeatMaxContinuations=${config.repeatMaxContinuations} repeatMinRepeats=${config.repeatMinRepeats} repeatMinChars=${config.repeatMinChars} errorContinue=${config.errorContinue} errorMaxContinuations=${config.errorMaxContinuations} configVersion=${config.configVersion} overrides=${config.overrides.length}`;
}

// src/host/auto-continue.ts
var CONTINUATION_SOURCE = `plugin:${PRODUCER_ID}`;
var STATE_MAX = 200;
var TRANSIENT_CONTINUE_CODES = /* @__PURE__ */ new Set([
  "PI_AI_ERROR",
  "TRANSPORT",
  "TIMEOUT",
  "SERVER",
  "EMPTY_RESPONSE",
  "INVALID_TOOL_ARGUMENTS",
  "STREAM_CLOSED",
  "MALFORMED_RESPONSE",
  "INVALID_RESPONSE",
  "PI_AI_NOT_WARMED",
  "UNKNOWN"
]);
function inboxBusy({ inbox }) {
  return inbox.nextTurn.length > 0 || inbox.nextStep.length > 0;
}
function lastTurnEnd(session) {
  const floor = Math.max(0, session.seq - 400);
  for (let i = session.seq - 1; i >= floor; i -= 1) {
    const event = session.eventAt(i);
    if (event?.type === "turn/end") return event.data;
    if (event?.type === "turn/start" || event?.type === "user/message") break;
  }
  return void 0;
}
function makeContinuationMessage(text) {
  return createUserMessage({
    content: [{ type: "text", text }],
    source: { kind: CONTINUATION_SOURCE }
  });
}
function visibleTextBeforeTurnEnd(session, turn) {
  const end = session.seq;
  for (let i = end - 1, floor = Math.max(-1, end - 120); i > floor; i -= 1) {
    const event = session.eventAt(i);
    if (event === void 0 || typeof event.type !== "string") continue;
    if (event.type === "turn/start" && event.data?.turn === turn) return false;
    if (event.type === "assistant/message") {
      if (event.data.message.content.some((part) => part.type === "text" && part.text.trim() !== "")) return true;
    }
  }
  return false;
}
var AutoContinue = class {
  /**
   * @param ctx - 插件上下文.
   * @param live - 生效配置的读取口.
   * @param models - 会话模型缓存.
   * @param observer - 观测计数.
   */
  constructor(ctx, live, models, observer, repetition, goals) {
    this.ctx = ctx;
    this.live = live;
    this.models = models;
    this.observer = observer;
    this.repetition = repetition;
    this.goals = goals;
  }
  ctx;
  live;
  models;
  observer;
  repetition;
  goals;
  states = /* @__PURE__ */ new Map();
  /** 挂上三条事件监听. */
  install() {
    this.ctx.on("session/event", (session, event) => {
      this.onSessionEvent(session, event);
    });
    this.ctx.on("agent/status", ({ agent, status }) => {
      if (status === "idle") this.onAgentIdle(agent);
    });
    this.ctx.on("session/disposed", (session) => {
      const id = String(session.id);
      this.states.delete(id);
      this.models.forget(id);
    });
    this.ctx.on("agent/disposed", ({ agent }) => {
      this.states.delete(String(agent.session.id));
    }, { global: true });
    this.ctx.effect(() => () => {
      this.states.clear();
    }, "dsh-llm-retry-settings: continuation state");
  }
  /** 会话账本 (按需创建, 超出上限丢最早插入的). */
  stateOf(id) {
    let state = this.states.get(id);
    if (state === void 0) {
      state = { counts: { token: 0, repeat: 0, error: 0 }, capped: /* @__PURE__ */ new Set(), generation: 0, lastTurn: -1 };
      this.states.set(id, state);
      while (this.states.size > STATE_MAX) {
        const oldest = this.states.keys().next().value;
        if (typeof oldest !== "string") break;
        this.states.delete(oldest);
      }
    }
    return state;
  }
  resetChain(state) {
    state.counts = { token: 0, repeat: 0, error: 0 };
    state.capped.clear();
    state.generation += 1;
  }
  onSessionEvent(session, event) {
    try {
      switch (event.type) {
        case "user/message": {
          const state = this.stateOf(String(session.id));
          const source = event.data?.source;
          const kind = source?.kind;
          if (kind === "user") {
            diag(`\u4EBA\u5DE5\u53D1\u8A00, \u91CD\u7F6E\u6062\u590D\u94FE session=${session.id}`);
            this.resetChain(state);
            return;
          }
          if (kind === CONTINUATION_SOURCE) diag(`\u7EED\u5199\u6D88\u606F\u5DF2\u5165\u4F1A\u8BDD session=${session.id}`);
          return;
        }
        // 模型名只在请求元数据里: payload 里只有 provider, overrides 的 model 匹配全靠这里.
        case "request/context":
        case "request/header": {
          const meta = event.type === "request/context" ? event.data : event.data?.header?.config;
          const model = meta?.model;
          if (typeof model === "string" && model !== "") {
            this.models.remember(
              String(session.id),
              typeof meta?.provider === "string" ? meta.provider : "",
              model
            );
          }
          return;
        }
        case "turn/end": {
          this.handleTurnEnd(session, event.data, "session/event");
          return;
        }
        default:
          return;
      }
    } catch (error) {
      diag(`\u81EA\u52A8\u7EED\u5199\u5904\u7406\u5F02\u5E38\uFF08session/event\uFF09\uFF1A${error instanceof Error ? `${error.message}
${error.stack ?? ""}` : String(error)}`);
      this.ctx.logger.warn("[dsh-llm-retry-settings] \u81EA\u52A8\u7EED\u5199\u5904\u7406\u5931\u8D25", error);
    }
  }
  onAgentIdle(agent) {
    try {
      const config = this.live.current();
      if (!config.autoContinue && !config.errorContinue && config.repeatMode !== "continue") return;
      const session = agent.session;
      if (this.ctx.agents.get(session.id) !== agent) return;
      const end = lastTurnEnd(session);
      if (end === void 0) return;
      this.handleTurnEnd(session, end, "agent/status");
    } catch (error) {
      diag(`\u81EA\u52A8\u7EED\u5199\u5904\u7406\u5F02\u5E38\uFF08agent/status\uFF09\uFF1A${String(error)}`);
    }
  }
  /**
   * 一次 turn/end 的唯一处理入口, 两条触发路径共用.
   * @param session - 会话.
   * @param via - 触发路径 (诊断用).
   */
  handleTurnEnd(session, { turn, reason }, via) {
    const { kind } = reason;
    const config = this.live.current();
    const state = this.stateOf(String(session.id));
    if (state.lastTurn === turn) return;
    state.lastTurn = turn;
    const repeated = this.repetition?.take(String(session.id), turn, reason) === true;
    const truncation = kind === "max-tokens";
    const transientFailure = kind === "error" && TRANSIENT_CONTINUE_CODES.has(reason.error.code);
    const recovery = repeated ? "repeat" : truncation ? "token" : transientFailure ? "error" : void 0;
    if (recovery === void 0) {
      if (kind === "completed") this.resetChain(state);
      return;
    }
    const policy = recoveryPolicy(config, recovery);
    diag(`turn/end via=${via} session=${session.id} turn=${turn} kind=${kind} recovery=${recovery} enabled=${policy.enabled} count=${state.counts[recovery]}/${policy.limit}`);
    if (!policy.enabled) return;
    if (state.counts[recovery] >= policy.limit) {
      if (!state.capped.has(recovery)) {
        state.capped.add(recovery);
        this.observer.hitCap(turn);
        diag(`bail via=${via}: \u6062\u590D\u6B21\u6570\u89E6\u9876 recovery=${recovery} count=${state.counts[recovery]}/${policy.limit} session=${session.id}`);
        this.ctx.logger.info(`[dsh-llm-retry-settings] ${recovery} \u81EA\u52A8\u6062\u590D\u5DF2\u8FBE\u4E0A\u9650 ${policy.limit}, session=${String(session.id)}`);
      }
      return;
    }
    const agent = this.ctx.agents.get(session.id);
    if (!agent || agent.session.id !== session.id) return;
    if (inboxBusy(agent)) {
      this.observer.skippedByUser(turn);
      diag(`bail via=${via}: inbox \u5DF2\u6709\u5F85\u5904\u7406\u6D88\u606F\uFF0C\u8DF3\u8FC7\u81EA\u52A8\u7EED\u5199 session=${String(session.id)}`);
      return;
    }
    const goalTicket = repeated ? this.goals?.ticket(agent, turn) : void 0;
    if (!repeated) this.goals?.clear(agent);
    const hasVisibleText = visibleTextBeforeTurnEnd(session, turn);
    const generation = state.generation;
    const sessionId = String(session.id);
    void agent.whenIdle().then(() => {
      if (state.lastTurn !== turn || state.generation !== generation || this.states.get(sessionId) !== state || this.ctx.agents.get(session.id) !== agent || agent.status !== "idle") {
        diag(`\u653E\u5F03\u8FC7\u671F\u6295\u9012 via=${via} session=${sessionId} turn=${turn}`);
        return;
      }
      if (inboxBusy(agent)) {
        this.observer.skippedByUser(turn);
        return;
      }
      const fresh = recoveryPolicy(this.live.current(), recovery);
      if (!fresh.enabled || state.counts[recovery] >= fresh.limit) return;
      const message = makeContinuationMessage(fresh.prompt);
      if (goalTicket) {
        if (!this.goals?.recover(agent, goalTicket, message)) {
          diag(`\u653E\u5F03 goal \u6062\u590D session=${sessionId} turn=${turn}: \u76EE\u6807\u5DF2\u53D8\u5316\u6216\u8F6E\u6B21\u8017\u5C3D`);
          return;
        }
      } else {
        agent.followup(message);
      }
      state.counts[recovery] += 1;
      const known = this.models.of(sessionId);
      this.observer.continued({ turn, provider: known?.provider, model: known?.model });
      diag(`\u7EED\u5199\u5DF2\u6295\u9012 via=${via} session=${sessionId} turn=${turn} recovery=${recovery} prompt=${fresh.custom ? "custom" : "default"} text=${hasVisibleText ? "yes" : "no"} count=${state.counts[recovery]}/${fresh.limit}`);
    }).catch((error) => {
      diag(`\u7EED\u5199\u6295\u9012\u5931\u8D25 via=${via} session=${sessionId} turn=${turn}: ${String(error)}`);
    });
  }
};

// src/host/goal-recovery.ts
var GoalRecovery = class {
  constructor(ctx) {
    this.ctx = ctx;
  }
  ctx;
  tickets = /* @__PURE__ */ new WeakMap();
  idleEdges = /* @__PURE__ */ new WeakSet();
  install() {
    this.ctx.on("agent/status", ({ agent, status }) => {
      if (status !== "idle") return;
      this.idleEdges.add(agent);
      queueMicrotask(() => {
        this.idleEdges.delete(agent);
      });
    }, { global: true, prepend: true });
    const on = this.ctx.on.bind(this.ctx);
    on("goal/changed", ({ agent, change }) => {
      const ticket = this.tickets.get(agent);
      if (!ticket) return;
      const automaticPause = change.operation === "pause" && this.idleEdges.has(agent) && this.ctx.agents.currentInitiator() === agent && change.goal?.id === ticket.goal.id && change.goal.revision === ticket.goal.revision + 1 && change.goal.roundsStarted === ticket.goal.roundsStarted;
      if (automaticPause && ticket.valid && ticket.pausedRevision === void 0) {
        ticket.pausedRevision = change.goal.revision;
      } else {
        ticket.valid = false;
      }
    }, { global: true });
    this.ctx.on("agent/disposed", ({ agent }) => {
      this.tickets.delete(agent);
    }, { global: true });
    this.ctx.effect(() => () => {
      this.tickets = /* @__PURE__ */ new WeakMap();
      this.idleEdges = /* @__PURE__ */ new WeakSet();
    }, "dsh-llm-retry-settings: goal recovery");
  }
  /** 必须在 cancel 前捕获, turn/end 时宿主可能已经解除 activation. */
  capture(agent, turn) {
    this.tickets.delete(agent);
    const service = this.ctx.get("goals");
    if (!service) return;
    const goal = service.get(agent);
    if (!goal || goal.phase !== "active" || goal.activation !== "armed") return;
    this.tickets.set(agent, { turn, service, goal: { ...goal }, valid: true });
  }
  ticket(agent, turn) {
    const ticket = this.tickets.get(agent);
    return ticket?.turn === turn ? ticket : void 0;
  }
  clear(agent) {
    this.tickets.delete(agent);
  }
  /** 恢复时交给正式 goal 驱动发下一轮, 插件只注入恢复提示词, 不另发 followup. */
  recover(agent, ticket, message) {
    if (this.tickets.get(agent) !== ticket || !ticket.valid || agent.status !== "idle") return false;
    if (this.ctx.get("goals") !== ticket.service || typeof agent.inject !== "function") return false;
    const current = ticket.service.get(agent);
    if (!current || current.id !== ticket.goal.id || current.roundsStarted !== ticket.goal.roundsStarted || current.roundsStarted >= current.maxGoalRounds) return false;
    const sameActive = current.phase === "active" && current.revision === ticket.goal.revision;
    const ownPause = current.phase === "paused" && current.revision === ticket.pausedRevision;
    if (!sameActive && !ownPause) return false;
    const restored = current.activation !== "armed" ? ticket.service.resume(agent, { id: current.id, revision: current.revision }) : current;
    this.tickets.delete(agent);
    const latest = ticket.service.get(agent);
    if (!latest || latest.id !== restored.id || latest.revision !== restored.revision || latest.phase !== "active" || latest.activation !== "armed" || agent.status !== "idle" || agent.inbox.nextTurn.length || agent.inbox.nextStep.length) return false;
    try {
      agent.inject(message);
    } catch (error) {
      diag(`goal \u6062\u590D\u63D0\u793A\u8BCD\u6CE8\u5165\u5931\u8D25 goal=${current.id}: ${String(error)}`);
    }
    diag(`goal \u5DF2\u6062\u590D goal=${current.id} turn=${ticket.turn}`);
    return true;
  }
};

// src/host/live-config.ts
var LiveConfig = class {
  live;
  /** settings scope 句柄; 服务未就绪时为 undefined. */
  scope;
  /** 上一次收敛的配置对象及其字段值, volatile 的 get() 返回稳定的不可变快照. */
  lastRaw = null;
  lastValues = /* @__PURE__ */ new Map();
  /**
   * @param config - 插件激活时 Loader 解析出的 Config.
   */
  constructor(config) {
    this.live = normalizeConfig(config);
    setDiagActive(this.live.enabled || this.live.autoContinue || this.live.errorContinue || this.live.repeatMode !== "off");
  }
  /** 最近一次同步后的值 (不触发重读). */
  get value() {
    return this.live;
  }
  /** 每次操作读取配置字段的最新值, 失败时沿用上次的有效快照. */
  current() {
    const scope = this.scope;
    if (scope !== void 0) {
      try {
        const raw = scope.get();
        if (raw !== this.lastRaw || this.fieldsChanged(raw)) this.sync(raw);
      } catch (error) {
        diag(`scope.get \u5931\u8D25\uFF0C\u6CBF\u7528 live\uFF1A${String(error)}`);
      }
    }
    return this.live;
  }
  /** 绑定 settings 作用域句柄. */
  bindScope(scope) {
    this.scope = scope;
  }
  /** 逐字段解引用比较, 热路径不复制配置或数组. */
  fieldsChanged(raw) {
    let count = 0;
    for (const key in raw) {
      if (!Object.hasOwn(raw, key)) continue;
      count += 1;
      if (!this.lastValues.has(key) || !Object.is(unvol(raw[key]), this.lastValues.get(key))) return true;
    }
    return count !== this.lastValues.size;
  }
  /** 字段级叠加: 给出且类型合法的字段才覆盖, 其余保留现值. */
  sync(next) {
    if (next === null || next === void 0 || typeof next !== "object") return;
    Object.assign(this.live, coerceConfig(next, this.live));
    this.lastRaw = next;
    this.lastValues.clear();
    for (const key in next) {
      if (Object.hasOwn(next, key)) this.lastValues.set(key, unvol(next[key]));
    }
    setDiagActive(this.live.enabled || this.live.autoContinue || this.live.errorContinue || this.live.repeatMode !== "off");
  }
};

// src/host/observation.ts
import { appendFileSync as appendFileSync2, mkdirSync as mkdirSync2, readFileSync as readFileSync2, statSync as statSync2, writeFileSync as writeFileSync2 } from "node:fs";
import { join as join2 } from "node:path";
var RECENT_MAX = 50;
var LOG_TAIL_MAX = 500;
var Observer = class _Observer {
  constructor(directory) {
    this.directory = directory;
    if (directory) this.file = join2(directory, "events.jsonl");
  }
  directory;
  startedAt = Date.now();
  retries = 0;
  continues = 0;
  capped = 0;
  skipped = 0;
  repetitions = 0;
  byCode = /* @__PURE__ */ Object.create(null);
  byProvider = /* @__PURE__ */ Object.create(null);
  recent = [];
  file;
  cached;
  /** 一次请求失败被重试链路接管. */
  retry(entry) {
    this.retries += 1;
    bump(this.byCode, entry.code);
    bump(this.byProvider, entry.provider);
    this.push({
      t: Date.now(),
      kind: "retry",
      code: entry.code,
      provider: entry.provider,
      model: entry.model,
      ...entry.turn === void 0 ? {} : { turn: entry.turn },
      delayMs: entry.delayMs
    });
  }
  /** 记录重复中止的元数据, 不保存模型输出文本. */
  repeated(entry) {
    this.repetitions += 1;
    this.push({
      t: Date.now(),
      kind: "repeat",
      turn: entry.turn,
      channel: entry.channel,
      period: entry.period,
      repeats: entry.repeats,
      chars: entry.chars,
      ...entry.provider === void 0 ? {} : { provider: entry.provider },
      ...entry.model === void 0 ? {} : { model: entry.model }
    });
  }
  /** 一轮自动续写已投递. */
  continued(entry) {
    this.continues += 1;
    this.push({
      t: Date.now(),
      kind: "continue",
      turn: entry.turn,
      ...entry.provider === void 0 ? {} : { provider: entry.provider },
      ...entry.model === void 0 ? {} : { model: entry.model }
    });
  }
  /** 连续续写触顶. */
  hitCap(turn) {
    this.capped += 1;
    this.push({ t: Date.now(), kind: "cap", turn });
  }
  /** 让位给用户自己排的消息. */
  skippedByUser(turn) {
    this.skipped += 1;
    this.push({ t: Date.now(), kind: "skip", turn });
  }
  /** 只读快照. */
  snapshot() {
    return {
      startedAt: this.startedAt,
      retries: this.retries,
      continues: this.continues,
      capped: this.capped,
      skipped: this.skipped,
      repetitions: this.repetitions,
      byCode: { ...this.byCode },
      byProvider: { ...this.byProvider },
      recent: [...this.recent]
    };
  }
  push(entry) {
    this.recent.push(entry);
    while (this.recent.length > RECENT_MAX) this.recent.shift();
    if (!this.file || !this.directory) return;
    try {
      mkdirSync2(this.directory, { recursive: true });
      const line = `${JSON.stringify(entry)}
`;
      const size = statSync2(this.file, { throwIfNoEntry: false })?.size ?? 0;
      const write2 = size + Buffer.byteLength(line) > 512 * 1024 ? writeFileSync2 : appendFileSync2;
      write2(this.file, line, { mode: 384 });
    } catch {
    }
  }
  /** 保留窗口内跨进程累计, 不把诊断文本或会话内容写入事件文件. */
  lifetime() {
    if (!this.file) return void 0;
    try {
      const { size, mtimeMs } = statSync2(this.file);
      const key = `${size}:${mtimeMs}`;
      if (this.cached?.key === key) return this.cached.totals;
      const total = new _Observer();
      for (const line of readFileSync2(this.file, "utf8").split("\n")) {
        if (!line) continue;
        let event;
        try {
          event = JSON.parse(line);
        } catch {
          continue;
        }
        if (!Number.isFinite(event?.t)) continue;
        switch (event.kind) {
          case "retry":
            total.retries++;
            if (typeof event.code === "string") bump(total.byCode, event.code);
            if (typeof event.provider === "string") bump(total.byProvider, event.provider);
            break;
          case "continue":
            total.continues++;
            break;
          case "cap":
            total.capped++;
            break;
          case "skip":
            total.skipped++;
            break;
          case "repeat":
            total.repetitions++;
            break;
          default:
            continue;
        }
        total.push(event);
      }
      const totals = total.snapshot();
      this.cached = { key, totals };
      return totals;
    } catch {
      return void 0;
    }
  }
};
function bump(bag, key) {
  if (key !== "") bag[key] = (bag[key] ?? 0) + 1;
}
function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
function installObservationRoutes(ctx, observer, sources) {
  ctx.inject(["connection"], (connectionCtx) => {
    try {
      const connection = connectionCtx.connection;
      const registry = connection?.fetch;
      if (registry === void 0 || typeof registry.register !== "function") {
        diag("connection.fetch \u4E0D\u53EF\u7528\uFF1A\u89C2\u6D4B\u8DEF\u7531\u672A\u6CE8\u518C\uFF08\u89C2\u6D4B\u9762\u677F\u5C06\u663E\u793A\u5360\u4F4D\uFF09");
        return;
      }
      registry.register({
        path: STATS_PATH,
        methods: ["GET"],
        requestBody: "buffered",
        fetch: async () => {
          const config = sources.config();
          return jsonResponse({
            plugin: PACKAGE_NAME,
            diagTag: DIAG_TAG,
            pid: process.pid,
            now: Date.now(),
            config: {
              ...config,
              errorContinuationPrompt: config.errorContinuationPrompt.trim() === "" ? "(\u5185\u7F6E\u9ED8\u8BA4)" : "(\u81EA\u5B9A\u4E49)",
              repeatContinuationPrompt: config.repeatContinuationPrompt.trim() === "" ? "(\u5185\u7F6E\u9ED8\u8BA4)" : "(\u81EA\u5B9A\u4E49)",
              continuationPrompt: config.continuationPrompt.trim() === "" ? "(\u5185\u7F6E\u9ED8\u8BA4)" : "(\u81EA\u5B9A\u4E49)"
            },
            stats: observer.snapshot(),
            lifetime: observer.lifetime(),
            models: sources.models()
          });
        }
      });
      registry.register({
        path: LOG_PATH,
        methods: ["GET"],
        requestBody: "buffered",
        fetch: async (request) => {
          const url = new URL(request.url);
          const asked = Number(url.searchParams.get("tail")?.trim() || "80");
          const tail = Math.min(Math.max(Number.isFinite(asked) ? Math.trunc(asked) : 80, 1), LOG_TAIL_MAX);
          try {
            const lines = readFileSync2(LOG_FILE, "utf8").split("\n");
            return jsonResponse({
              path: LOG_FILE,
              tail,
              lines: lines.slice(Math.max(0, lines.length - 1 - tail), lines.length - 1)
            });
          } catch (error) {
            return jsonResponse({ path: LOG_FILE, tail: 0, lines: [], error: String(error) });
          }
        }
      });
      diag(`\u89C2\u6D4B\u8DEF\u7531\u5DF2\u6CE8\u518C\uFF1A${STATS_PATH} / ${LOG_PATH}`);
    } catch (error) {
      diag(`\u89C2\u6D4B\u8DEF\u7531\u6CE8\u518C\u5931\u8D25\uFF1A${String(error)}`);
    }
  });
}

// src/host/policy.ts
var globCache = /* @__PURE__ */ new Map();
function globMatch(pattern2, value) {
  const normalized = (pattern2 ?? "").trim().toLowerCase();
  if (normalized === "" || normalized === "*") return true;
  const candidate = (value ?? "").toLowerCase();
  if (!normalized.includes("*")) return normalized === candidate;
  let compiled = globCache.get(normalized);
  if (compiled === void 0) {
    const escaped = normalized.split("*").map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".*");
    compiled = new RegExp(`^${escaped}$`);
    if (globCache.size > 64) globCache.clear();
    globCache.set(normalized, compiled);
  }
  return compiled.test(candidate);
}
function matchOverride(rows, provider, model) {
  return rows.find((row) => {
    if (!row || !globMatch(row.provider, provider)) return false;
    const pattern2 = (row.model ?? "").trim();
    return pattern2 === "" || pattern2 === "*" || model !== "" && globMatch(pattern2, model);
  });
}
function installRetryPolicy(ctx, live, models, observer) {
  const budgets = /* @__PURE__ */ new WeakMap();
  ctx.on("agent/request-finish", async (payload, next) => {
    const { reason, retryPolicy: policy, config: { provider, model } } = payload;
    models.remember(payload.agent.id, provider, model);
    if (reason.kind !== "error" && reason.kind !== "aborted") return next();
    const config = live.current();
    if (!config.enabled || !policy || payload.signal.aborted) return next();
    const { code, providerRetryAfterMs: hint } = reason.failure;
    const row = matchOverride(config.overrides, provider, model);
    const value = (key) => row && row[key] >= 0 ? row[key] : config[key];
    const maxDelayMs = value("maxDelayMs");
    const used = config.honorProviderRetryAfter && hint !== void 0 && Number.isFinite(hint) && hint > 0 ? Math.min(hint, config.maxProviderRetryAfterMs) : void 0;
    const backoff = {
      initialDelayMs: Math.min(value("initialDelayMs"), maxDelayMs),
      maxDelayMs: Math.max(maxDelayMs, used ?? 0),
      jitterRatio: value("jitterRatio")
    };
    if (used !== void 0 && used !== hint) {
      payload.reason = { ...reason, failure: { ...reason.failure, providerRetryAfterMs: used } };
    }
    const previous = budgets.get(payload.agent);
    const count = previous && previous.turn === payload.turn && previous.step === payload.step ? previous.count : 0;
    const maxRetries = value("maxRetries");
    payload.retryPolicy = policy.mode === "normal" ? { ...policy, ...backoff, maxRetries: count >= maxRetries ? 0 : maxRetries, retryableCodes: [.../* @__PURE__ */ new Set([...policy.retryableCodes, ...config.retryableCodes])] } : { ...policy, ...backoff };
    diag(`request-finish code=${code} provider=${provider} model=${model} retryAfter=${hint ?? "-"} applied=${used ?? "-"}`);
    const action = await next();
    if (action?.kind === "retry") {
      if (policy.mode === "normal") budgets.set(payload.agent, { turn: payload.turn, step: payload.step, count: count + 1 });
      observer.retry({ code, provider, model, turn: payload.turn, delayMs: used ?? backoff.initialDelayMs });
    }
    return action;
  }, { prepend: true });
}

// src/host/repetition/detector.ts
var MAX_REPEAT_PERIOD = 1024;
var CHECK_STEP = 32;
var RepetitionDetector = class {
  tail = [];
  unchecked = 0;
  rule;
  pendingHighSurrogate = "";
  push(text, rule) {
    if (this.rule?.minRepeats !== rule.minRepeats || this.rule?.minChars !== rule.minChars) {
      this.tail = [];
      this.unchecked = 0;
      this.pendingHighSurrogate = "";
      this.rule = { ...rule };
    }
    if (text === "") return void 0;
    text = this.pendingHighSurrogate + text;
    this.pendingHighSurrogate = "";
    const last = text.charCodeAt(text.length - 1);
    if (last >= 55296 && last <= 56319) {
      this.pendingHighSurrogate = text.slice(-1);
      text = text.slice(0, -1);
    }
    const limit = Math.max(rule.minChars, MAX_REPEAT_PERIOD * rule.minRepeats);
    for (const char of text) {
      this.tail.push(char);
      this.unchecked += 1;
      if (this.unchecked < CHECK_STEP) continue;
      this.unchecked = 0;
      if (this.tail.length > limit) this.tail.splice(0, this.tail.length - limit);
      const hit = this.detect(rule);
      if (hit !== void 0) return hit;
    }
    return void 0;
  }
  detect(rule) {
    const size = this.tail.length;
    if (size < rule.minChars) return void 0;
    const maxPeriod = Math.min(MAX_REPEAT_PERIOD, Math.floor(size / rule.minRepeats));
    for (let period = 1; period <= maxPeriod; period += 1) {
      const repeats = Math.max(rule.minRepeats, Math.ceil(rule.minChars / period));
      const chars = period * repeats;
      if (chars > size) continue;
      let matched = true;
      for (let i = size - 1; i >= size - chars + period; i -= 1) {
        if (this.tail[i] !== this.tail[i - period]) {
          matched = false;
          break;
        }
      }
      if (matched) return { period, repeats, chars };
    }
    return void 0;
  }
};

// src/host/repetition/guard.ts
var REPEAT_CANCEL_REASON = "dsh-llm-retry-settings:repeated-output";
var RepetitionGuard = class {
  constructor(ctx, live, models, observer, goals) {
    this.ctx = ctx;
    this.live = live;
    this.models = models;
    this.observer = observer;
    this.goals = goals;
  }
  ctx;
  live;
  models;
  observer;
  goals;
  attempts = /* @__PURE__ */ new WeakMap();
  pending = /* @__PURE__ */ new Map();
  install() {
    this.ctx.on("agent/assistant-stream", ({ agent, frame }) => {
      try {
        this.onFrame(agent, frame);
      } catch (error) {
        diag(`\u91CD\u590D\u68C0\u6D4B\u5931\u8D25: ${String(error)}`);
        this.ctx.logger.warn("[dsh-llm-retry-settings] \u91CD\u590D\u68C0\u6D4B\u5931\u8D25", error);
      }
    }, { global: true });
    this.ctx.on("agent/disposed", ({ agent }) => {
      this.attempts.delete(agent);
      this.pending.delete(String(agent.session.id));
    }, { global: true });
    this.ctx.on("session/disposed", (session) => {
      this.pending.delete(String(session.id));
    });
    this.ctx.effect(() => () => {
      this.attempts = /* @__PURE__ */ new WeakMap();
      this.pending.clear();
    }, "dsh-llm-retry-settings: repetition state");
  }
  /** 只认本进程本回合的检测结果, 真人停止及旧会话恢复不得触发自动续写. */
  take(sessionId, turn, reason) {
    const pendingTurn = this.pending.get(sessionId);
    if (pendingTurn === void 0 || pendingTurn !== turn) return false;
    this.pending.delete(sessionId);
    return reason?.kind === "aborted" && reason.reason?.kind === "hook" && reason.reason.reason === REPEAT_CANCEL_REASON;
  }
  onFrame(agent, frame) {
    if (frame.type === "end") {
      this.attempts.delete(agent);
      return;
    }
    if (frame.type === "start") {
      this.attempts.set(agent, {
        attemptId: String(frame.attemptId),
        turn: frame.turn,
        stopped: false,
        blocks: /* @__PURE__ */ new Map()
      });
      return;
    }
    const config = this.live.current();
    const state = this.attempts.get(agent);
    if (config.repeatMode === "off") {
      state?.blocks.clear();
      return;
    }
    if (state === void 0 || state.stopped || state.attemptId !== String(frame.attemptId)) return;
    const chunk = frame.chunk;
    if (chunk.type === "block-end") {
      state.blocks.delete(`text-delta:${chunk.index}`);
      state.blocks.delete(`reasoning-delta:${chunk.index}`);
      return;
    }
    if (chunk.type !== "text-delta" && chunk.type !== "reasoning-delta") return;
    const key = `${chunk.type}:${chunk.index}`;
    let detector = state.blocks.get(key);
    if (detector === void 0) {
      detector = new RepetitionDetector();
      state.blocks.set(key, detector);
      while (state.blocks.size > 32) state.blocks.delete(state.blocks.keys().next().value);
    }
    const hit = detector.push(chunk.text, {
      minRepeats: config.repeatMinRepeats,
      minChars: config.repeatMinChars
    });
    if (hit === void 0) return;
    const sessionId = String(agent.session.id);
    state.stopped = true;
    this.pending.set(sessionId, state.turn);
    while (this.pending.size > 200) this.pending.delete(this.pending.keys().next().value);
    try {
      try {
        this.goals?.capture(agent, state.turn);
      } catch (error) {
        diag(`\u6355\u83B7 goal \u72B6\u6001\u5931\u8D25: ${String(error)}`);
      }
      agent.cancel({ kind: "hook", reason: REPEAT_CANCEL_REASON }, { keepInbox: true });
    } catch (error) {
      this.pending.delete(sessionId);
      throw error;
    }
    const known = this.models.of(sessionId);
    this.observer.repeated({
      turn: state.turn,
      provider: known?.provider,
      model: known?.model,
      channel: chunk.type === "reasoning-delta" ? "reasoning" : "text",
      ...hit
    });
    diag(`\u91CD\u590D\u8F93\u51FA\u5DF2\u4E2D\u6B62 session=${sessionId} turn=${state.turn} channel=${chunk.type} period=${hit.period} repeats=${hit.repeats} chars=${hit.chars}`);
  }
};

// src/host/session-models.ts
var STATE_MAX2 = 200;
var SessionModels = class {
  entries = /* @__PURE__ */ new Map();
  /** 记住一个会话最近一次请求的 provider / model. */
  remember(sessionId, provider, model) {
    this.entries.set(sessionId, { provider, model });
    while (this.entries.size > STATE_MAX2) {
      const oldest = this.entries.keys().next().value;
      if (typeof oldest !== "string") break;
      this.entries.delete(oldest);
    }
  }
  /** 该会话最近一次请求的模型名; 不知道时是空串. */
  modelOf(sessionId) {
    return this.entries.get(sessionId)?.model ?? "";
  }
  /** 该会话最近一次请求的 provider / model. */
  of(sessionId) {
    return this.entries.get(sessionId);
  }
  /** 会话离场即清, 避免长跑进程里无界增长. */
  forget(sessionId) {
    this.entries.delete(sessionId);
  }
  /** 只读快照 (观测路由用). */
  snapshot() {
    return Object.fromEntries(this.entries);
  }
};

// src/host/settings.ts
function installSettings(ctx, live, config) {
  live.bindScope({ get: () => config });
  live.sync(config);
  ctx.on("loader/volatile-update", () => {
    live.sync(config);
    diag(`settings sync(volatile): ${summaryOf(live.value)}`);
  });
  ctx.inject(["settings"], (sctx) => {
    try {
      const settings = sctx.settings;
      if (settings === void 0 || typeof settings.configure !== "function") {
        diag("settings \u670D\u52A1\u7F3A\u5C11 configure\uFF0C\u8DF3\u8FC7\u8868\u5355\u58F0\u660E");
        return;
      }
      try {
        sctx.effect(
          () => settings.configure({ auto: false }, ctx.fiber),
          "dsh-llm-retry-settings: settings presentation"
        );
      } catch (error) {
        diag(`settings.configure \u5931\u8D25\uFF08\u53EF\u80FD\u5DF2\u914D\u7F6E\u8FC7\u540C\u4E00 fiber\uFF09\uFF1A${String(error)}`);
      }
      let disposed = false;
      sctx.effect(() => () => {
        disposed = true;
      }, "dsh-llm-retry-settings: migration lifetime");
      void (async () => {
        try {
          await ctx.loader.await();
          if (disposed || !settings.describe || !settings.mutate) return;
          const id = ctx.fiber.entry?.options.id;
          const descriptor = settings.describe().find((row) => row.ns === id);
          if (!descriptor || (descriptor.value.configVersion ?? 1) >= CONFIG_VERSION) return;
          const ops = Object.entries(migrationPatch(descriptor.value)).filter(([, value]) => value !== void 0).map(([key, value]) => ({ op: "set", path: [key], value }));
          await settings.mutate(descriptor.ns, [
            ...ops,
            { op: "unset", path: ["repeatDetection"] },
            { op: "unset", path: ["continueOnError"] }
          ], descriptor.revision);
          diag(`\u914D\u7F6E\u8FC1\u79FB\u5B8C\u6210 version=${CONFIG_VERSION} ns=${descriptor.ns}`);
        } catch (error) {
          diag(`\u914D\u7F6E\u8FC1\u79FB\u5199\u56DE\u5931\u8D25, \u7EE7\u7EED\u4F7F\u7528\u8FC1\u79FB\u540E\u7684\u6709\u6548\u914D\u7F6E: ${String(error)}`);
          ctx.logger.warn("[dsh-llm-retry-settings] \u914D\u7F6E\u8FC1\u79FB\u5199\u56DE\u5931\u8D25", error);
        }
      })();
      diag(`settings presentation configured (ns=${ENTRY_ID}) ${summaryOf(live.value)}`);
    } catch (error) {
      diag(`settings \u6CE8\u518C\u5931\u8D25\uFF1A${String(error)}`);
      ctx.logger.warn("[dsh-llm-retry-settings] settings \u6CE8\u518C\u5931\u8D25", error);
    }
  });
}

// src/index.ts
var name = "dsh-llm-retry-settings";
var inject = ["settings", "agents", "sessions"];
function apply(ctx, config) {
  const live = new LiveConfig(config);
  const models = new SessionModels();
  const observer = new Observer(LOG_DIR);
  diag(`activate ${DIAG_TAG} pid=${process.pid} inject=[${inject.join(",")}] ${summaryOf(live.value)}`);
  installSettings(ctx, live, config);
  installRetryPolicy(ctx, live, models, observer);
  const goals = new GoalRecovery(ctx);
  goals.install();
  const repetition = new RepetitionGuard(ctx, live, models, observer, goals);
  repetition.install();
  new AutoContinue(ctx, live, models, observer, repetition, goals).install();
  installObservationRoutes(ctx, observer, {
    config: () => live.current(),
    models: () => models.snapshot()
  });
}
export {
  Config,
  DEFAULTS,
  apply,
  inject,
  name
};
