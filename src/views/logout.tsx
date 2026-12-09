import React from 'react';
import { useNavigate } from 'react-router-dom';
import { pizzaService } from '../service/service';
import View from './view';
import { User } from '../service/pizzaService';

interface Props {
  setUser: (user: User | null) => void;
}

export default function Logout(props: Props) {
  const navigate = useNavigate();
  const [errMessage, setErrMessage] = React.useState('');

  React.useEffect(() => {
    (async () => {
      try {
        await pizzaService.logout();
        props.setUser(null);
        navigate('/');
      } catch (err: any) {
        // The local token is already cleared; tell the user the server session may still be active.
        props.setUser(null);
        setErrMessage(`Logout did not complete on the server: ${err?.message ?? 'unknown error'}. You have been logged out on this device.`);
      }
    })();
  }, []);

  return (
    <View title='Logout'>
      {errMessage ? <div className='text-orange-700 bg-yellow-100 p-2 rounded-md'>⚠️ {errMessage}</div> : <div className='text-neutral-100'>Logging out ...</div>}
    </View>
  );
}
