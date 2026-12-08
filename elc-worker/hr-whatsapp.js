import { WorkerEntrypoint } from 'cloudflare:workers';
import { PLLATO_TECH_INSTANCE } from './wa-channel-policy.js';
import { GreenSendUnknown, sendGreenOnce } from './wa-green-send.js';

export class HRWhatsApp extends WorkerEntrypoint {
  async sendIntake({ phone, link, template }) {
    if (!/^[1-9]\d{9,14}$/.test(phone) || !/^hr_intake_[a-z0-9_]+$/.test(template)
        || !/^https:\/\/pllato\.kz\/app\/hr\/intake\.html#[a-f0-9]{64}$/.test(link)) {
      return { state: 'failed', id: null };
    }
    const channel = await this.env.DB.prepare('SELECT * FROM wa_channels WHERE id_instance=? AND active=1')
      .bind(PLLATO_TECH_INSTANCE).first();
    if (!channel || channel.conn_state !== 'up') return { state:'failed', id:null };
    const message = 'Здравствуйте! Спасибо за интерес к работе в Pllato. Вы прошли первый этап отбора — тестирование. Следующий шаг — входная анкета. В анкете 10 вопросов о вашем опыте и рабочих ситуациях. Заполнение займёт около 10 минут.\n\nЗаполнить анкету: ' + link + '\n\nПосле отправки мы ознакомимся с вашими ответами и сообщим о следующем шаге.';
    try {
      const {idMessage} = await sendGreenOnce(this.env, channel, 'sendMessage', {chatId:phone+'@c.us',message,linkPreview:false});
      return { state:'sent', id:idMessage };
    } catch (error) {
      if (error instanceof GreenSendUnknown) return { state:'uncertain', id:null };
      // Only a provider rejection is definitive. Storage failures leave the request uncertain.
      if (/^Green API отклонил отправку/.test(error.message)) return { state:'failed', id:null };
      throw error;
    }
  }
}
