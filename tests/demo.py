"""Made-up demo data for the checks. Fictional people and plans only: this repo is public."""
import datetime as dt

OWNER = '11111111-1111-1111-1111-111111111111'


def day(n):
    return (dt.date.today() + dt.timedelta(days=n)).isoformat()


def items():
    it = []
    add = lambda d: it.append(d)
    # people
    for i, (pid, name, every) in enumerate([('pa', 'Alex', 14), ('pb', 'Bea', 21), ('pc', 'Cal', 21), ('pd', 'Dana', 30),
                                            ('pe', 'Eli', 30), ('pf', 'Fin', 45), ('pg', 'Gus', 60)]):
        add({'id': pid, 'sec': 'people', 'title': name, 'every': every})
    # hobbies, each with a few logged sessions ("Did it")
    for hid, name in [('h1', 'Bouldering'), ('h2', 'Piano'), ('h3', 'Pottery'), ('h4', 'Sketching'), ('h5', 'Running')]:
        add({'id': hid, 'sec': 'hobbies', 'title': name})
    add({'id': 'log1', 'sec': 'event', 'title': 'Bouldering', 'date': day(-1), 'hobby': 'h1', 'log': True})
    add({'id': 'log2', 'sec': 'event', 'title': 'Piano', 'date': day(0), 'hobby': 'h2'})  # old-style log, no flag
    # plans on the calendar
    add({'id': 'ev1', 'sec': 'event', 'title': 'Dinner with Alex', 'date': day(2), 'time': '19:00', 'people': ['pa'], 'loc': 'The Corner Cafe'})
    add({'id': 'ev2', 'sec': 'event', 'title': 'Planned climb', 'date': day(4), 'hobby': 'h1', 'people': ['pb']})
    add({'id': 'ev3', 'sec': 'event', 'title': 'Weekend away', 'date': day(9), 'end': day(11)})
    # to do (more than fits), dump (with one long thought), goals
    for i in range(9):
        add({'id': f'td{i}', 'sec': 'todo', 'title': f'Demo task number {i + 1}'})
    for i in range(6):
        add({'id': f'in{i}', 'sec': 'inbox', 'title': f'Short demo thought {i + 1}'})
    add({'id': 'inlong', 'sec': 'inbox', 'title': 'A deliberately long demo thought that goes on and on so that it needs more than three lines on a phone screen, which is exactly when the Read more link should appear underneath it instead of the whole thing filling the card'})
    for i in range(3):
        add({'id': f'gl{i}', 'sec': 'goals', 'title': f'Demo life goal {i + 1}', 'note': 'A short note'})
    add({'id': 'w1', 'sec': 'wins', 'title': 'Demo good thing', 'date': day(-2)})
    # PhD
    for i, st in enumerate(['active', 'ready', 'blocked', 'active', 'parked']):
        add({'id': f'st{i}', 'sec': 'stream', 'title': f'Demo workstream {i + 1}', 'status': st, 'prog': 20 * i, 'note': 'Notes'})
    for i in range(3):
        add({'id': f'pt{i}', 'sec': 'phdtodo', 'title': f'Demo PhD action {i + 1}', 'date': day(10 + i)})
    add({'id': 'pl1', 'sec': 'phdlog', 'title': 'Demo research log entry', 'date': day(-3)})
    # training
    for eid, name, kind in [('ex1', 'Squat', 'strength'), ('ex2', 'Bench press', 'strength'), ('ex3', 'Row', 'strength')]:
        add({'id': eid, 'sec': 'exercise', 'title': name, 'kind': kind})
    add({'id': 'plan1', 'sec': 'plan', 'title': 'Demo push day', 'rows': [{'ex': 'ex1', 'sets': 3, 'reps': 5}, {'ex': 'ex2', 'sets': 3, 'reps': 8}]})
    add({'id': 'plan2', 'sec': 'plan', 'title': 'Demo pull day', 'rows': [{'ex': 'ex3', 'sets': 4, 'reps': 8}]})
    add({'id': 'wo1', 'sec': 'workout', 'title': 'Demo push day', 'date': day(-5), 'sets': [{'ex': 'ex1', 'w': 60, 'r': 5}]})
    # cooking, garage, quests
    add({'id': 'rc1', 'sec': 'recipe', 'title': 'Demo curry', 'mins': 30, 'serves': 2, 'tags': ['quick']})
    for bid, name, stt in [('bk1', 'Demo road bike', 'riding'), ('bk2', 'Demo project bike', 'building'), ('bk3', 'Demo donor bike', 'donor')]:
        add({'id': bid, 'sec': 'bike', 'title': name, 'status': stt, 'note': 'Demo note'})
    for i in range(3):
        add({'id': f'q{i}', 'sec': 'quests', 'title': f'Demo quest {i + 1}'})
    # settings: compact on; layouts include a duplicated card on purpose (must still show once)
    add({'id': 'settings', 'sec': 'settings', 'compact': {'phone': True, 'wide': True},
         'home': {'pack': True, 'order': ['reminders', 'bikes', 'bikes', 'dice', 'hot', 'lists', 'folks', 'jar', 'quests'],
                  'size': {'reminders': 'm', 'bikes': 's', 'dice': 's', 'hot': 'm', 'folks': 's', 'lists': 'l', 'jar': 'l', 'quests': 'l'},
                  'hidden': [], 'st': {}, 'side': {}},
         'homeP': {'pack': True, 'order': ['reminders', 'bikes', 'bikes', 'dice', 'hot', 'lists', 'folks', 'jar'],
                   'size': {'bikes': 's', 'dice': 's', 'hot': 's', 'folks': 's', 'lists': 'l', 'jar': 'l'}, 'hidden': [], 'st': {}, 'side': {}}})
    return it


def db():
    rows = [{'owner': OWNER, 'id': x['id'], 'data': x} for x in items()]
    return {
        'items': rows,
        'hangouts': [{'id': 'hg1', 'owner': OWNER, 'token': 'demotoken1', 'title': 'Demo catch-up', 'note': 'Demo note',
                      'host_name': 'Me', 'people': ['pa', 'pb'], 'status': 'open', 'final': None, 'created_at': day(-1) + 'T10:00:00Z'}],
        'hangout_options': [{'id': f'ho{i}', 'hangout_id': 'hg1', 'kind': 'when', 'day': day(5 + i), 'label': ''} for i in range(3)],
        'hangout_replies': [{'id': 'hr1', 'hangout_id': 'hg1', 'name': 'Alex', 'votes': {'ho0': 'yes', 'ho1': 'no'}, 'comment': 'Demo comment', 'seen': True, 'updated_at': day(0) + 'T09:00:00Z'}],
    }
