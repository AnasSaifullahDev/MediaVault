import PinGrid from './PinGrid.jsx'
import MobileTable from './MobileTable.jsx'

export default function MobileDashboardMedia({ view, ...props }) {
  return view === 'table' ? <MobileTable {...props} /> : <PinGrid {...props} />
}
