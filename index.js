require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  Events,
} = require("discord.js");

const token = process.env.DISCORD_TOKEN?.trim();

process.on("unhandledRejection", reason => {
  console.error("[UNHANDLED REJECTION]", reason);
});

process.on("uncaughtException", error => {
  console.error("[UNCAUGHT EXCEPTION]", error);
  process.exitCode = 1;
});

if (!token) {
  console.error("FEHLER: Die Umgebungsvariable DISCORD_TOKEN fehlt.");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

const command = new SlashCommandBuilder()
  .setName("joindiscord")
  .setDescription("Veröffentlicht eine Discord-Einladung für alle Servermitglieder.")
  .addStringOption(option =>
    option
      .setName("code")
      .setDescription("Discord-Einladungscode oder vollständiger Einladungslink")
      .setRequired(true)
      .setMaxLength(200)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

const cooldowns = new Map();
const COOLDOWN_MS = 5 * 60 * 1000;

function makeInviteUrl(input) {
  const value = input.trim();
  const match = value.match(
    /^(?:https?:\/\/)?(?:www\.)?(?:discord\.gg\/|discord\.com\/invite\/)?([a-zA-Z0-9-]+)\/?$/i
  );

  return match ? `https://discord.gg/${match[1]}` : null;
}

async function registerGuildCommand(guild) {
  try {
    await guild.commands.set([command.toJSON()]);
    console.log(`/joindiscord wurde für Server "${guild.name}" registriert.`);
  } catch (error) {
    console.error(`Command-Registrierung für Server "${guild.name}" fehlgeschlagen:`, error);
  }
}

client.once(Events.ClientReady, async readyClient => {
  console.log(`Bot ist online: ${readyClient.user.tag}`);

  for (const guild of readyClient.guilds.cache.values()) {
    await registerGuildCommand(guild);
  }
});

client.on(Events.GuildCreate, registerGuildCommand);

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "joindiscord") return;

  if (!interaction.inGuild()) {
    return interaction.reply({
      content: "Dieser Befehl funktioniert nur auf einem Discord-Server.",
      ephemeral: true,
    });
  }

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    return interaction.reply({
      content: "Du benötigst dafür die Berechtigung „Server verwalten“.",
      ephemeral: true,
    });
  }

  const inviteUrl = makeInviteUrl(interaction.options.getString("code", true));
  if (!inviteUrl) {
    return interaction.reply({
      content: "Ungültiger Link. Gib einen Einladungscode oder einen Link wie https://discord.gg/abc123 ein.",
      ephemeral: true,
    });
  }

  const now = Date.now();
  const lastUsed = cooldowns.get(interaction.guildId) ?? 0;
  const remaining = COOLDOWN_MS - (now - lastUsed);

  if (remaining > 0) {
    return interaction.reply({
      content: `Bitte warte noch ${Math.ceil(remaining / 1000)} Sekunden.`,
      ephemeral: true,
    });
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    const channel = interaction.channel;
    if (!channel || !channel.isTextBased() || !channel.send) {
      return interaction.editReply("In diesem Kanal kann ich keine Nachrichten senden.");
    }

    const botMember = interaction.guild.members.me;
    const permissions = channel.permissionsFor(botMember);

    if (
      !permissions?.has(PermissionFlagsBits.ViewChannel) ||
      !permissions.has(PermissionFlagsBits.SendMessages) ||
      !permissions.has(PermissionFlagsBits.MentionEveryone)
    ) {
      return interaction.editReply(
        "Mir fehlen Rechte in diesem Kanal: „Kanal ansehen“, „Nachrichten senden“ und „@everyone, @here und alle Rollen erwähnen“."
      );
    }

    await channel.send({
      content: `@everyone 📢 **Du möchtest unserem Discord beitreten?**\nHier ist die Einladung: ${inviteUrl}`,
      allowedMentions: { parse: ["everyone"] },
    });

    cooldowns.set(interaction.guildId, Date.now());
    await interaction.editReply("Die Einladung wurde erfolgreich veröffentlicht.");
  } catch (error) {
    console.error("Fehler beim Veröffentlichen der Einladung:", error);
    await interaction.editReply("Die Nachricht konnte nicht gesendet werden. Bitte prüfe die Bot-Rechte und die Start-Logs.");
  }
});

client.on(Events.Error, error => {
  console.error("Discord-Client-Fehler:", error);
});

client.login(token).catch(error => {
  console.error("Bot-Login fehlgeschlagen. Prüfe DISCORD_TOKEN:", error);
  process.exit(1);
});
