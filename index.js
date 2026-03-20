const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ChannelType,
  PermissionsBitField,
  Events
} = require('discord.js');

const ms = require('ms');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const giveaways = new Map();

// ✅ YOUR IDS
const STAFF_ROLE_ID = "1483504061968810145";
const CATEGORY_ID = "1484524918212268142";

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on(Events.InteractionCreate, async interaction => {

  // 🎁 CREATE GIVEAWAY
  if (interaction.isChatInputCommand()) {

    if (interaction.commandName === 'gcreate') {

      const item = interaction.options.getString('item');
      const timeStr = interaction.options.getString('time');
      const description = interaction.options.getString('description');
      const winnerCount = interaction.options.getInteger('winners');

      const time = ms(timeStr);
      if (!time) {
        return interaction.reply({ content: 'Invalid time!', ephemeral: true });
      }

      const button = new ButtonBuilder()
        .setCustomId('join_giveaway')
        .setLabel('🎉 Join Giveaway')
        .setStyle(ButtonStyle.Success);

      const row = new ActionRowBuilder().addComponents(button);

      const embed = new EmbedBuilder()
        .setTitle(`🎁 ${item}`)
        .setDescription(
          `${description}\n\n⏳ Ends in: **${timeStr}**\n🏆 Winners: **${winnerCount}**\n👑 Host: ${interaction.user}`
        )
        .setColor('Gold');

      const msg = await interaction.reply({
        embeds: [embed],
        components: [row],
        fetchReply: true
      });

      giveaways.set(msg.id, {
        users: [],
        winnerCount,
        item,
        guildId: interaction.guild.id
      });

      // ⏳ END GIVEAWAY
      setTimeout(async () => {

        const data = giveaways.get(msg.id);

        if (!data || data.users.length === 0) {
          await msg.edit({
            content: 'No participants 😢',
            embeds: [],
            components: []
          });
          return;
        }

        // 🎯 PICK WINNERS
        const shuffled = data.users.sort(() => 0.5 - Math.random());
        const winners = shuffled.slice(0, data.winnerCount);

        await msg.edit({
          content: `🎉 Winners: ${winners.join(', ')} | Prize: **${data.item}**`,
          embeds: [],
          components: []
        });

        const guild = client.guilds.cache.get(data.guildId);

        // 🎟 CREATE PRIVATE CHANNEL FOR EACH WINNER
        for (const user of winners) {

          const member = await guild.members.fetch(user.id);

          const channel = await guild.channels.create({
            name: `🎉-${member.user.username}`,
            type: ChannelType.GuildText,
            parent: CATEGORY_ID,
            permissionOverwrites: [
              {
                id: guild.roles.everyone,
                deny: [PermissionsBitField.Flags.ViewChannel]
              },
              {
                id: member.id,
                allow: [PermissionsBitField.Flags.ViewChannel]
              },
              {
                id: STAFF_ROLE_ID,
                allow: [PermissionsBitField.Flags.ViewChannel]
              }
            ]
          });

          channel.send(`🎉 Congrats ${member}! You won **${data.item}**\nStaff will contact you here.`);
        }

        giveaways.delete(msg.id);

      }, time);
    }
  }

  // 🎉 JOIN BUTTON
  if (interaction.isButton()) {

    if (interaction.customId === 'join_giveaway') {

      const data = giveaways.get(interaction.message.id);

      if (!data) {
        return interaction.reply({ content: 'Giveaway ended!', ephemeral: true });
      }

      if (data.users.find(u => u.id === interaction.user.id)) {
        return interaction.reply({ content: 'You already joined!', ephemeral: true });
      }

      data.users.push(interaction.user);

      interaction.reply({ content: 'You joined the giveaway 🎉', ephemeral: true });
    }
  }
});

client.login(process.env.MTQ4NDQxNTk1MDA1NTgwMDkwMg.Grmw9T.XaHTJzNnasRT8AuvSFOcIOC5Y_sOlvehEblHOE);