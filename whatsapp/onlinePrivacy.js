import fs from 'node:fs';
import path from 'node:path';

function getBotId(sock) {
    const raw = sock.user?.id || '';
    const id = raw.split(':')[0].split('@')[0];

    if (!id) throw new Error('ᴄᴏᴜʟᴅ ɴᴏᴛ ɪᴅᴇɴᴛɪғʏ ᴛʜɪs ʙᴏᴛ ᴀᴄᴄᴏᴜɴᴛ.');
    return id;
}

function getSnapshotPath(botId) {
    return path.resolve('database', `online_privacy_${botId}.json`);
}

function validSettings(settings) {
    const validLast = ['all', 'contacts', 'contact_blacklist', 'none'];
    const validOnline = ['all', 'match_last_seen'];

    return settings &&
        validLast.includes(settings.last) &&
        validOnline.includes(settings.online);
}

export async function disableOnlinePrivacy(sock) {
    if (
        typeof sock.fetchPrivacySettings !== 'function' ||
        typeof sock.updateLastSeenPrivacy !== 'function' ||
        typeof sock.updateOnlinePrivacy !== 'function'
    ) {
        throw new Error('ᴛʜɪs ᴡʜᴀᴛsᴀᴘᴘ ᴄᴏɴɴᴇᴄᴛɪᴏɴ ᴅᴏᴇs ɴᴏᴛ sᴜᴘᴘᴏʀᴛ ᴘʀɪᴠᴀᴄʏ ᴜᴘᴅᴀᴛᴇs.');
    }

    const botId = getBotId(sock);
    const file = getSnapshotPath(botId);

    const current = await sock.fetchPrivacySettings(true);

    if (!validSettings(current)) {
        throw new Error('ᴄᴏᴜʟᴅ ɴᴏᴛ sᴀғᴇʟʏ ʀᴇᴀᴅ ᴛʜᴇ ᴏʀɪɢɪɴᴀʟ ᴘʀɪᴠᴀᴄʏ sᴇᴛᴛɪɴɢs.');
    }

    if (fs.existsSync(file)) {
        if (current.last === 'none' && current.online === 'match_last_seen') {
            return 'ᴏɴʟɪɴᴇ ᴀɴᴅ ʟᴀsᴛ sᴇᴇɴ ᴀʀᴇ ᴀʟʀᴇᴀᴅʏ ʜɪᴅᴅᴇɴ. ᴜsᴇ .onlineon ᴛᴏ ʀᴇsᴛᴏʀᴇ ʏᴏᴜʀ ᴘʀᴇᴠɪᴏᴜs sᴇᴛᴛɪɴɢs.';
        }

        throw new Error('ᴀ sᴀᴠᴇᴅ ᴘʀɪᴠᴀᴄʏ ʙᴀᴄᴋᴜᴘ ᴀʟʀᴇᴀᴅʏ ᴇxɪsᴛs. ᴜsᴇ .onlineon ʙᴇғᴏʀᴇ sᴛᴀʀᴛɪɴɢ ᴀɢᴀɪɴ.');
    }

    const original = {
        last: current.last,
        online: current.online
    };

    fs.writeFileSync(file, JSON.stringify({
        botId,
        savedAt: new Date().toISOString(),
        original
    }, null, 2), { mode: 0o600 });

    try {
        await sock.updateLastSeenPrivacy('none');
        await sock.updateOnlinePrivacy('match_last_seen');

        const verified = await sock.fetchPrivacySettings(true);

        if (
            verified.last !== 'none' ||
            verified.online !== 'match_last_seen'
        ) {
            throw new Error('ᴡʜᴀᴛsᴀᴘᴘ ᴅɪᴅ ɴᴏᴛ ᴄᴏɴғɪʀᴍ ᴛʜᴇ ʀᴇǫᴜᴇsᴛᴇᴅ ᴘʀɪᴠᴀᴄʏ sᴇᴛᴛɪɴɢs.');
        }

        return 'ᴏɴʟɪɴᴇ ᴀɴᴅ ʟᴀsᴛ sᴇᴇɴ ʜɪᴅᴅᴇɴ sᴜᴄᴄᴇssғᴜʟʟʏ.\n\nɴᴏʙᴏᴅʏ ᴄᴀɴ sᴇᴇ ᴛʜᴇsᴇ ᴅᴇᴛᴀɪʟs ɴᴏᴡ.\n\nᴜsᴇ .onlineon ᴛᴏ ʀᴇsᴛᴏʀᴇ ʏᴏᴜʀ ᴘʀᴇᴠɪᴏᴜs ᴘʀɪᴠᴀᴄʏ sᴇᴛᴛɪɴɢs.\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x';
    } catch (error) {
        try {
            await sock.updateLastSeenPrivacy(original.last);
            await sock.updateOnlinePrivacy(original.online);

            const restored = await sock.fetchPrivacySettings(true);

            if (
                restored.last === original.last &&
                restored.online === original.online
            ) {
                fs.unlinkSync(file);
            } else {
                throw new Error('ᴏʀɪɢɪɴᴀʟ sᴇᴛᴛɪɴɢs ᴄᴏᴜʟᴅ ɴᴏᴛ ʙᴇ ᴠᴇʀɪғɪᴇᴅ.');
            }
        } catch {
            throw new Error(
                'ᴘʀɪᴠᴀᴄʏ ᴜᴘᴅᴀᴛᴇ ғᴀɪʟᴇᴅ. ᴛʜᴇ ᴏʀɪɢɪɴᴀʟ sᴇᴛᴛɪɴɢs ʙᴀᴄᴋᴜᴘ ᴡᴀs ᴋᴇᴘᴛ. ᴛʀʏ .onlineon ᴛᴏ ʀᴇsᴛᴏʀᴇ ᴛʜᴇᴍ.'
            );
        }

        throw new Error(`ᴘʀɪᴠᴀᴄʏ ᴜᴘᴅᴀᴛᴇ ғᴀɪʟᴇᴅ ᴀɴᴅ ᴛʜᴇ ᴏʀɪɢɪɴᴀʟ sᴇᴛᴛɪɴɢs ᴡᴇʀᴇ ʀᴇsᴛᴏʀᴇᴅ: ${error.message}`);
    }
}

export async function restoreOnlinePrivacy(sock) {
    if (
        typeof sock.fetchPrivacySettings !== 'function' ||
        typeof sock.updateLastSeenPrivacy !== 'function' ||
        typeof sock.updateOnlinePrivacy !== 'function'
    ) {
        throw new Error('ᴛʜɪs ᴡʜᴀᴛsᴀᴘᴘ ᴄᴏɴɴᴇᴄᴛɪᴏɴ ᴅᴏᴇs ɴᴏᴛ sᴜᴘᴘᴏʀᴛ ᴘʀɪᴠᴀᴄʏ ᴜᴘᴅᴀᴛᴇs.');
    }

    const botId = getBotId(sock);
    const file = getSnapshotPath(botId);

    if (!fs.existsSync(file)) {
        return 'ɴᴏ sᴀᴠᴇᴅ ᴘʀɪᴠᴀᴄʏ ʙᴀᴄᴋᴜᴘ ᴡᴀs ғᴏᴜɴᴅ. ɴᴏᴛʜɪɴɢ ᴡᴀs ᴄʜᴀɴɢᴇᴅ.';
    }

    const snapshot = JSON.parse(fs.readFileSync(file, 'utf8'));

    if (snapshot.botId !== botId || !validSettings(snapshot.original)) {
        throw new Error('ᴛʜᴇ sᴀᴠᴇᴅ ᴘʀɪᴠᴀᴄʏ ʙᴀᴄᴋᴜᴘ ɪs ɪɴᴠᴀʟɪᴅ. ɪᴛ ʜᴀs ʙᴇᴇɴ ᴋᴇᴘᴛ sᴀғᴇʟʏ.');
    }

    await sock.updateLastSeenPrivacy(snapshot.original.last);
    await sock.updateOnlinePrivacy(snapshot.original.online);

    const verified = await sock.fetchPrivacySettings(true);

    if (
        verified.last !== snapshot.original.last ||
        verified.online !== snapshot.original.online
    ) {
        throw new Error('ᴡʜᴀᴛsᴀᴘᴘ ᴅɪᴅ ɴᴏᴛ ᴄᴏɴғɪʀᴍ ᴛʜᴇ ʀᴇsᴛᴏʀᴇᴅ sᴇᴛᴛɪɴɢs. ᴛʜᴇ ʙᴀᴄᴋᴜᴘ ᴡᴀs ᴋᴇᴘᴛ; ᴛʀʏ ᴀɢᴀɪɴ.');
    }

    fs.unlinkSync(file);

    return 'ʏᴏᴜʀ ᴘʀᴇᴠɪᴏᴜs ᴡʜᴀᴛsᴀᴘᴘ ᴘʀɪᴠᴀᴄʏ sᴇᴛᴛɪɴɢs ʜᴀᴠᴇ ʙᴇᴇɴ ʀᴇsᴛᴏʀᴇᴅ sᴜᴄᴄᴇssғᴜʟʟʏ.\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x';
}
