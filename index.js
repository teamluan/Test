require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  SlashCommandBuilder,
  PermissionFlagsBits,
  Events,
} = require("discord.js");

const token = process.env.DISCORD_TOKEN?.trim();

if (!token) {
  console.error("[CONFIG] DISCORD_TOKEN fehlt. Trage den Token in den Umgebungsvariablen deines Hosters ein.");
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
    console.log(`[COMMAND] /joindiscord registriert: ${guild.name}`);
  } catch (error) {
    console.error(`[COMMAND] Registrierung fehlgeschlagen (${guild.name}):`, error);
  }
}

client.once(Events.ClientReady, async readyClient => {
  console.log(`[READY] Eingeloggt als ${readyClient.user.tag}`);
  console.log(`[READY] Verbunden mit ${readyClient.guilds.cache.size} Server(n).`);

  for (const guild of readyClient.guilds.cache.values()) {
    await registerGuildCommand(guild);
  }
});

client.on(Events.GuildCreate, guild => {
  void registerGuildCommand(guild);
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "joindiscord") return;

  try {
    if (!interaction.inGuild()) {
      return await interaction.reply({
        content: "Dieser Befehl funktioniert nur auf einem Discord-Server.",
        ephemeral: true,
      });
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      return await interaction.reply({
        content: "Du benötigst dafür die Berechtigung „Server verwalten“.",
        ephemeral: true,
      });
    }

    const inviteUrl = makeInviteUrl(interaction.options.getString("code", true));
    if (!inviteUrl) {
      return await interaction.reply({
        content: "Ungültiger Link. Gib einen Einladungscode oder einen Link wie https://discord.gg/abc123 ein.",
        ephemeral: true,
      });
    }

    const lastUsed = cooldowns.get(interaction.guildId) ?? 0;
    const remaining = COOLDOWN_MS - (Date.now() - lastUsed);
    if (remaining > 0) {
      return await interaction.reply({
        content: `Bitte warte noch ${Math.ceil(remaining / 1000)} Sekunden.`,
        ephemeral: true,
      });
    }

    await interaction.deferReply({ ephemeral: true });

    const channel = interaction.channel;
    if (!channel?.isTextBased() || typeof channel.send !== "function") {
      return await interaction.editReply("In diesem Kanal kann ich keine Nachrichten senden.");
    }

    const botMember = interaction.guild.members.me;
    const permissions = botMember ? channel.permissionsFor(botMember) : null;

    if (
      !permissions?.has(PermissionFlagsBits.ViewChannel) ||
      !permissions.has(PermissionFlagsBits.SendMessages) ||
      !permissions.has(PermissionFlagsBits.MentionEveryone)
    ) {
      return await interaction.editReply(
        "Mir fehlen Rechte: „Kanal ansehen“, „Nachrichten senden“ und „@everyone erwähnen“."
      );
    }

    await channel.send({
      content: `@everyone 📢 **Du möchtest unserem Discord beitreten?**\nHier ist die Einladung: ${inviteUrl}`,
      allowedMentions: { parse: ["everyone"] },
    });

    cooldowns.set(interaction.guildId, Date.now());
    await interaction.editReply("Die Einladung wurde erfolgreich veröffentlicht.");
  } catch (error) {
    console.error("[COMMAND ERROR]", error);

    const message = "Beim Ausführen ist ein Fehler aufgetreten. Bitte prüfe die Bot-Rechte.";
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(message).catch(() => {});
    } else {
      await interaction.reply({ content: message, ephemeral: true }).catch(() => {});
    }
  }
});

client.on(Events.Error, error => {
  console.error("[DISCORD CLIENT ERROR]", error);
});

client.on("shardError", error => {
  console.error("[SHARD ERROR]", error);
});

client.on("shardDisconnect", (event, shardId) => {
  console.warn(`[SHARD ${shardId}] Verbindung getrennt (Code ${event.code}). Discord.js versucht normalerweise, erneut zu verbinden.`);
});

client.on("shardReconnecting", shardId => {
  console.log(`[SHARD ${shardId}] Verbindung wird wiederhergestellt.`);
});

process.on("unhandledRejection", error => {
  console.error("[UNHANDLED REJECTION]", error);
});

process.on("uncaughtException", error => {
  console.error("[UNCAUGHT EXCEPTION]", error);
  console.error("Der Prozess wird beendet, damit der Hoster ihn sauber neu starten kann.");
  process.exit(1);
});

async function startBot() {
  console.log("[START] Starte Discord-Bot...");
  console.log("[START] Node.js:", process.version);

  try {
    await client.login(token);
    console.log("[LOGIN] Discord-Anmeldung erfolgreich.");
  } catch (error) {
    console.error("[LOGIN ERROR] Discord-Anmeldung fehlgeschlagen:", error);
    console.error("Prüfe den Bot-Token im Developer Portal und ob er zurückgesetzt wurde.");
    process.exit(1);
  }
}

startBot();
