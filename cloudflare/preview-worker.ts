import vinext from 'vinext/server/fetch-handler';
import { withRequestDatabase } from '../src/lib/db';

const worker = {
  fetch(...args: Parameters<typeof vinext.fetch>) {
    return withRequestDatabase(() => vinext.fetch(...args));
  },
};

export default worker;
