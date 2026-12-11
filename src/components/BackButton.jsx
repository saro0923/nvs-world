import { useNavigate } from 'react-router'
import { ArrowLeftIcon } from './Icons'

/** Returns to the previous page, or to the shop if the visitor arrived straight here. */
export function BackButton() {
  const navigate = useNavigate()
  // React Router numbers this visit's history entries; 0 means there is no earlier page of ours.
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))
  return (
    <button type="button" className="back-button" onClick={goBack} aria-label="Back" title="Back">
      <ArrowLeftIcon />
    </button>
  )
}
