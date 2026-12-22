// The rulebook, straight from the one file in the repo, so the app and the paper can't disagree.
import text from '../RULEBOOK.md?raw'

const bold = (s) => s.split(/\*\*(.+?)\*\*/).map((x, i) => (i % 2 ? <b>{x}</b> : x))
const cells = (l) => l.split('|').slice(1, -1).map((c) => c.trim())
function block(b) {
  const l = b.split('\n')
  if (b[0] === '>') return <figure class="note loud">{l.map((x) => x.slice(2)).filter(Boolean).map((x) => <p>{bold(x)}</p>)}</figure>
  if (b.startsWith('- ')) return <ul>{l.map((x) => <li>{bold(x.slice(2))}</li>)}</ul>
  if (b[0] === '|') return <table><thead><tr>{cells(l[0]).map((c) => <th>{c}</th>)}</tr></thead><tbody>{l.slice(2).map((r) => <tr>{cells(r).map((c) => <td>{c}</td>)}</tr>)}</tbody></table>
  return <p>{bold(b)}</p>
}
const parts = text.trim().split(/^## /m).map((p, i) => { const [head, ...rest] = i ? p.split('\n') : ['', ...p.split('\n').slice(1)]; return { head, blocks: rest.join('\n').trim().split(/\n\n+/).filter(Boolean) } })
const loud = parts.find((p) => p.blocks.some((b) => b[0] === '>'))

// In the middle of a game: what somebody would read out, and the rest folded up until you want it.
export const How = () => <div class="how book">{block(loud.blocks.find((b) => b[0] === '>'))}<h3>And then it gets worse</h3>{parts.slice(1).filter((p) => p !== loud).map((p) => <details><summary>{p.head}</summary>{p.blocks.map(block)}</details>)}</div>
// The whole thing on one page, for reading or printing.
export const Book = () => <article class="book whole"><h1>No Hard Feelings</h1>{parts.map((p) => <section>{p.head && <h2>{p.head}</h2>}{p.blocks.map(block)}</section>)}</article>
