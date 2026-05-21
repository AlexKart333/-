import TradePanel from '../components/TradePanel.jsx';
import Leaderboard from '../components/Leaderboard.jsx';
import ChatPanel from '../components/ChatPanel.jsx';
import styles from '../styles/App.module.css';

export default function SocialScreen(props) {
  const chatDistrict = props.selectedDistrict?.is_mine ? props.selectedDistrict : props.myDistricts[0];
  return (
    <div className={styles.screenGrid}>
      <TradePanel {...props} />
      <Leaderboard {...props} />
      <ChatPanel {...props} district={chatDistrict} />
    </div>
  );
}
