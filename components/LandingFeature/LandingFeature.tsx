import LandingFeatureIcon, {
  type LandingFeatureIconName,
} from '@/components/LandingFeatureIcon/LandingFeatureIcon'
import './LandingFeature.css'

type LandingFeatureProps = {
  icon: LandingFeatureIconName
  title: string
  subtitle: string
}

export default function LandingFeature({
  icon,
  title,
  subtitle,
}: LandingFeatureProps) {
  return (
    <div className="landing-feature">
      <span className="landing-feature__icon">
        <LandingFeatureIcon name={icon} />
      </span>
      <p className="landing-feature__title">{title}</p>
      <p className="landing-feature__subtitle">{subtitle}</p>
    </div>
  )
}
