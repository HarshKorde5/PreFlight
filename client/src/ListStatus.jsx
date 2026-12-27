export default function ListStatus({ list, name }) {
  if (list.error) {
    return (
      <div className="list-error">
        <p className="error" role="alert">{list.error}</p>
        <button type="button" className="secondary" onClick={list.retry}>Retry {name}</button>
      </div>
    )
  }
  if (!list.data) return <p role="status">Loading {name}…</p>
  return null
}
