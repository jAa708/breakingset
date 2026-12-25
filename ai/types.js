// Types shared by the AI library. The Draft is the only thing a model may hand over;
// a Company is always built by code from a checked Draft.

/** What the page writes for the owner. The reader of the owner's words keeps the six of `Lang`. */

export function emptyDraft()        {
  return { customers: [], suppliers: [], loans: [], channels: [], existing_protections: [] };
}

// ---- where the words come from ------------------------------------------------------------

// ---- what checking a model's output leaves behind -----------------------------------------

/** Two figures for the same thing. `settled` = the one the owner said is right; without it the person has to choose. */

/** Somebody or something the owner names without the figure that would let us use it: worth a question. */

/** Something the reader found that the step after it does not trust: it is not in the Draft any more, or it stays and has to be confirmed. */

// ---- the door to a model ------------------------------------------------------------------

/** What a message carries besides our own instructions. Remote doors need consent for each. */

// ---- origin of every number of the Company -------------------------------------------------

