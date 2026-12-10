// The honest error screen: what failed, that the entries are kept, what to do next, and a way back.
// It is not the "page not found" screen (that one is for an address that does not exist).
import { h } from "../lib/dom.js";
import { guide } from "../lib/ui.js";
import { describeFailure } from "../lib/failure.js";
import { t } from "../lib/i18n.js";

// options.back: where "Check my answers" style links go; options.retry: called by the Try again button.
export function failed(err, hint, options = {}) {
  const f = describeFailure(err, hint);
  const actions = [];
  if (options.retry) actions.push(h("button", { type: "button", class: "btn", onclick: options.retry }, t("failed.retry")));
  if (options.back) actions.push(h("a", { class: "btn ghost", href: options.back.href }, options.back.text));
  actions.push(h("a", { class: "link", href: "#/" }, t("failed.start")));
  return h("section", { class: "hero failed", "data-failure": f.kind },
    guide("calm", 120),
    h("h1", { tabindex: "-1" }, f.title),
    h("p", { class: "lead" }, f.what),
    h("p", { class: "note", role: "status" }, f.kept),
    h("ul", { class: "list" }, f.next.map((s) => h("li", {}, s))),
    h("div", { class: "actions" }, actions));
}
