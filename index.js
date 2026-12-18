require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require("discord.js");

const token = process.env.DISCORD_TOKEN;

if (!token) {
  console.error("DISCORD_TOKEN fehlt. Bitte in den Umgebungsvariablen setzen.");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

const command = new SlashCommandBuilder()
  .setName("joindiscord")
  .setDescription("Lädt alle Mitglieder mit einer Discord-Einladung ein.")
  .addStringOption(option =>
    option
      .setName("code")
      .setDescription("Discord-Einladungscode oder Einladungslink")
      .setRequired(true)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

const cooldowns = new Map();
const COOLDOWN_MS = 5 * 60 * 1000;

function makeInviteUrl(input) {
  const value = input.trim();
  const match = value.match(/^(?:https?:\/\/)?(?:www\.)?(?:discord\.gg\/|discord\.com\/invite\/)?([a-zA-Z0-9-]+)\/?$/i);

  if (!match) return null;
  return `https://discord.gg/${match[1]}`;
}

client.once("ready", async () => {
  console.log(`Bot ist online: ${client.user.tag}`);

  try {
    const rest = new REST({ version: "10" }).setToken(token);
    await rest.put(Routes.applicationCommands(client.user.id), {
      body: [command.toJSON()],
    });
    console.log("Slash-Command /joindiscord wurde registriert.");
  } catch (error) {
    console.error("Slash-Command konnte nicht registriert werden:", error);
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "joindiscord") return;

  if (!interaction.inGuild()) {
    return interaction.reply({
      content: "Dieser Befehl kann nur auf einem Server verwendet werden.",
      ephemeral: true,
    });
  }

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    return interaction.reply({
      content: "Dafür benötigst du die Berechtigung „Server verwalten“.",
      ephemeral: true,
    });
  }

  const now = Date.now();
  const lastUsed = cooldowns.get(interaction.guildId) ?? 0;
  const remaining = COOLDOWN_MS - (now - lastUsed);

  if (remaining > 0) {
    const seconds = Math.ceil(remaining / 1000);
    return interaction.reply({
      content: `Bitte warte noch ${seconds} Sekunden, bevor du den Befehl erneut verwendest.`,
      ephemeral: true,
    });
  }

  const inviteUrl = makeInviteUrl(interaction.options.getString("code", true));

  if (!inviteUrl) {
    return interaction.reply({
      content: "Ungültiger Einladungscode. Nutze einen Discord-Code oder einen Link wie https://discord.gg/abc123.",
      ephemeral: true,
    });
  }

  cooldowns.set(interaction.guildId, now);

  try {
    await interaction.channel.send({
      content: `@everyone 📢 **Du möchtest unserem Discord beitreten?**\nHier ist die Einladung: ${inviteUrl}`,
      allowedMentions: { parse: ["everyone"] },
    });

    await interaction.reply({
      content: "Die Discord-Einladung wurde mit einer @everyone-Erwähnung veröffentlicht.",
      ephemeral: true,
    });
  } catch (error) {
    cooldowns.delete(interaction.guildId);
    console.error("Einladung konnte nicht gesendet werden:", error);

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({
        content: "Die Nachricht konnte nicht gesendet werden. Prüfe die Bot-Berechtigungen.",
        ephemeral: true,
      }).catch(() => {});
    } else {
      await interaction.reply({
        content: "Die Nachricht konnte nicht gesendet werden. Prüfe die Bot-Berechtigungen.",
        ephemeral: true,
      }).catch(() => {});
    }
  }
});

client.login(token);
