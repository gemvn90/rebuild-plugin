import { Migration } from '@nocobase/server';
import { authType } from '../../constants';

export default class UpdateAutoSignupMigration extends Migration {
  appVersion = '<0.14.0-alpha.8';

  async up() {
    const satisfied = await this.app.version.satisfies('<=0.14.0-alpha.8');
    if (!satisfied) {
      return;
    }

    const repository = this.db.getRepository('authenticators');
    const items = await repository.find({
      filter: {
        authType,
      },
    });

    await this.db.sequelize.transaction(async (transaction) => {
      for (const item of items) {
        const currentOptions = item.options || {};
        const nextOptions = {
          public: { autoSignup: true, ...(currentOptions.public || {}) },
          oidc: { userBindField: 'email', ...(currentOptions.oidc || {}) },
        };

        item.set('options', nextOptions);
        await item.save({ transaction });
      }
    });
  }

  async down() {}
}
