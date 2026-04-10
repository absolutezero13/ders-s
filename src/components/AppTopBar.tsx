interface AppTopBarProps {
  schoolName: string
}

export function AppTopBar({ schoolName }: AppTopBarProps) {
  return (
    <div className="topbar">
      <div className="topbar-center">
        <div className="topbar-school">{schoolName}</div>
        <h1>Ders Çalışma Programı</h1>
      </div>

      <div className="topbar-prepared">
        <strong>Hazırlayan:</strong>
        <br />
        Sezer Özdemir
        <br />
        Psikolojik Danışman
      </div>
    </div>
  )
}
