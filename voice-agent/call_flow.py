"""Resolve a single caller turn using the editor's keyword and branch rules."""
import unicodedata


def normal_words(value):
    text = unicodedata.normalize("NFKC", value).lower()
    words = "".join(ch if unicodedata.category(ch)[0] in "LMN" else " " for ch in text)
    return " ".join(words.split())


def next_turn(flow, previous, question):
    words = f" {normal_words(question)} "
    target = flow[previous].get("next")
    visited = []
    for _ in range(len(flow)):
        if not target:
            return None, visited
        block = flow[target]
        visited.append(target)
        if block["kind"] != "condition":
            return block, visited
        terms = (normal_words(term) for term in block["text"].split(","))
        match = any(term and f" {term} " in words for term in terms)
        target = block["next" if match else "otherwise"]
    raise ValueError("Invalid flow")
